import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zNamingfoxSearchBody } from "./schema/inputs.ts";

const zRules = zNamingfoxSearchBody.shape.rules.unwrap();

/**
 * `POST /searches` — find domain names for a description.
 *
 * ASYNC. The submit answers `202 {id, status: "running", poll_after_s}`; the
 * lifecycle reads `GET /searches/{id}` until `status` is `done` or `failed`.
 * The submit carries `Idempotency-Key: {runId}:submit`, so a retried start
 * gets the first search back and never holds credits twice.
 */
export default defineEndpoint({
    meta: {
        displayName: "Find Domain Names",
        summary:
            "Domain names for a product description, checked against the registry and scored, with reasons.",
        description: "Describe a product, company or website and get domain " +
            "names for it. NamingFox writes the ideas, checks each one " +
            "against the domain registry, drops every name with a " +
            "registration record, and scores what is left from 1 to 10 for " +
            "fit, recall, spelling and sound. `domains` is the plain list; " +
            "`names` adds the score, a short review, the other endings and " +
            "an estimated value; `runners_up` lists good names that were not picked. " +
            "Set the endings (.com, .io, .ai and 5 more), the number of " +
            "words, how common the words are, the score level and how many " +
            "names you want. You pay for names delivered, and a search that " +
            "finds none costs nothing. Use it to name a startup, an app, a " +
            "shop or a side project. It does not check a name you already " +
            "have, register domains or search trademarks.",
        docsUrl: "https://namingfox.com/docs",
        categories: ["domain-names"],
        notes: [
            "A search takes 1 to 9 minutes; more names, or a higher " +
            "min_score, take longer.",
            "The largest rules.target depends on rules.min_score: 20 at " +
            "7.0, 15 at 7.5, 10 at 8.0, 5 at 8.5, 3 at 9.0. A larger one " +
            "answers 400 and costs nothing, so set rules.target (default 10) " +
            "when min_score is 8.5 or more.",
            "When fewer names reach min_score than asked for, the list is " +
            "filled with the next best names, never under 7.0, each at the " +
            "price of its own level.",
            '`registry: "no record"` means the registry has no ' +
            "registration for the name. A registry can still hold it back " +
            "or price it as premium, so confirm it at a registrar.",
            "409 `busy` means the account already runs its limit of " +
            "searches: nothing was charged, send the request again in a " +
            "minute.",
        ],
    },
    request: { method: "POST", path: "/searches" },
    input: {
        schema: {
            // NamingFox's own defaults (OpenAPI `Rules`), stated here because
            // `min_score` and `target` set the price.
            body: zNamingfoxSearchBody.extend({
                rules: zRules.extend({
                    min_score: zRules.shape.min_score.unwrap().default(7),
                    target: zRules.shape.target.unwrap().default(10),
                }).prefault({}),
            }),
        },
    },
    /** NamingFox starts no new round after 300 s + 20 s a name (700 s at 20
     *  names), and the round under way then finishes. */
    timeouts: { requestMs: 30_000, runMs: 1_200_000, pollMs: 10_000 },
    lifecycle: {
        start: async ({ data, utils }) => {
            const res = await utils.request({
                headers: {
                    ...data.request.headers,
                    "Idempotency-Key": data.run.runId + ":submit",
                },
            });
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const id = utils.json.optionalGet(res.body, "$.id");
            if (typeof id !== "string" || id === "") {
                // Retriable: the same retry key gets the same search back.
                throw new Error("NamingFox did not return a search id");
            }
            return { kind: "RUNNING", state: { externalRunId: id } };
        },
        poll: async ({ data, utils, logger }) => {
            const id = data.lifecycle.state.externalRunId;
            if (id === undefined) {
                throw Object.assign(
                    new Error("namingfox poll without externalRunId"),
                    { retriable: false },
                );
            }
            const res = await utils.http({
                method: "GET",
                path: "/v1/searches/" + encodeURIComponent(id),
            });
            if (res.status === 408 || res.status === 429 || res.status >= 500) {
                // The status READ failed, not the search: it keeps running
                // and keeps its credits. `Retry-After` is in seconds.
                const after = Number(res.headers["retry-after"]);
                const pollAfterMs = after > 0
                    ? Math.min(after * 1000, 60_000)
                    : 15_000;
                logger.warn("namingfox status read failed, polling again", {
                    id,
                    status: res.status,
                    pollAfterMs,
                });
                return { kind: "RUNNING", pollAfterMs };
            }
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const status = utils.json.get(res.body, "$.status");
            if (status === "running") return { kind: "RUNNING" };
            if (status === "failed") {
                // A failed search is a 200 that kept no credits and no names.
                const reason = utils.json.optionalGet(res.body, "$.error");
                return {
                    kind: "COMPLETED",
                    httpStatus: 502,
                    providerHttpStatus: res.status,
                    output: {
                        error: {
                            code: "search_failed",
                            message: typeof reason === "string"
                                ? reason
                                : "The search failed",
                        },
                    },
                };
            }
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: res.body,
            };
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            label: "NamingFox credits",
            description: "1 to 10 credits for each name delivered, by its " +
                "score level",
            consumes: { credit: "default", amount: 1 },
        },
        /** What NamingFox holds on the submit: the level's price for every
         *  name asked for. */
        estimate: ({ data }) => {
            const { min_score, target } = data.input.body.rules;
            const price = min_score >= 9
                ? 10
                : min_score >= 8.5
                ? 5
                : min_score >= 8
                ? 3
                : min_score >= 7.5
                ? 2
                : 1;
            return { counts: { CREDIT: price * target } };
        },
    },
});
