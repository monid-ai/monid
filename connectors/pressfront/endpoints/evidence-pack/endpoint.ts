import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zEvidencePackPathParams } from "./schema/inputs.ts";

/**
 * `GET /v1/traces/{id}/evidence/pack`: the sealed zip Pressfront builds for a
 * finished NAME trace, a few minutes after the trace finishes. Pressfront
 * answers 200 either way:
 *   {ready: false, status: "none" | "building", url: null}  not there yet
 *   {ready: false, status: "failed", url: null}             the build did not
 *                                                           finish; Pressfront
 *                                                           retries it within
 *                                                           the hour
 *   {ready: true, status: "ready", url, expiresIn: 3600}    the pack, with a
 *                                                           one-hour link
 * and prices only the last one. So this is ASYNC, the way pressfront#traces
 * is: the same GET is repeated every 15 s until the answer says `ready` and
 * carries a `url`, and that one answer settles and bills. Pressfront has no
 * hold (`wait`) on this route.
 *
 * BILLING: $9.99 per run that settles with a ready pack. Everything else
 * settles as a non-2xx, which the engine zero-bills: a build that failed
 * (synthesized 503), an answer that says no pack will come (the demo key's
 * invented trace, a sample trace: synthesized 409), a story trace (422
 * `not_a_name_trace`), a trace still running (409 `not_ready`). A run that
 * reaches runMs before the pack is ready ends in the engine's TIMEOUT, having
 * read no ready answer. Pressfront prices EVERY ready answer, so a second run
 * for a new link bills again: the description says so.
 */
export default defineEndpoint({
    meta: {
        displayName: "Pressfront Evidence Pack",
        summary: "The sealed evidence pack of a finished name trace: a zip " +
            "of every saved post with hashes and a time-stamp.",
        description: "Get the evidence pack of a finished Pressfront trace " +
            "of a name, by the trace `id`. Pressfront builds the pack a few " +
            "minutes after the trace finishes: one capture record per post " +
            "(the text as it stood, ids, times, the raw source record and, " +
            "on Bluesky, the signed repo proof), screenshots, Internet " +
            "Archive copies where taken, a SHA-256 manifest and an RFC 3161 " +
            "time-stamp on it. This waits until the pack is ready (checking " +
            "every 15 seconds, up to 15 minutes), then returns `url` (a " +
            "download link for the zip that works for one hour, " +
            "`expiresIn` 3600), `file` (its name), `counts` (what is " +
            "inside: posts, pages, accounts, screenshots, archived copies " +
            "and more), `bytes`, `sha256` (of the zip), `manifestSha256`, " +
            "`tsa` (the time-stamp: ok, time, authority), `builtAt`, " +
            "`version`, `addenda` (later looks at pending archive copies) " +
            "and `pending`. The pack never changes once sealed. Name traces " +
            "only: a story trace has no pack and answers 422 " +
            "`not_a_name_trace`.",
        docsUrl: "https://pressfront.co/developers",
        categories: ["twitter"],
        notes: [
            "Billed $9.99 only when the pack comes back ready with its " +
            "link. A pack still building, a build that failed, a story " +
            "trace and a trace still running cost nothing.",
            "The download link works for one hour: fetch the zip right " +
            "away and keep it. Running this again for a new link bills " +
            "$9.99 again.",
            "If the pack is not ready within 15 minutes the run times out " +
            "and nothing is charged; run it again later.",
        ],
    },
    endpoint: "/traces/{id}/evidence/pack",
    request: { method: "GET", path: "/traces/{id}/evidence/pack" },
    input: { schema: { pathParams: zEvidencePackPathParams } },
    // no hold on this route: a plain read every 15 s, for up to 15 minutes
    timeouts: { requestMs: 30_000, runMs: 900_000, pollMs: 15_000 },
    lifecycle: {
        start: async ({ data, utils, logger }) => {
            const url = data.request.url;
            logger.info("pressfront evidence pack", { url });
            const res = await utils.http({ method: "GET", url });
            if (res.status < 200 || res.status >= 300) {
                // a story trace, a trace still running, no such trace:
                // DATA, zero-billed
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const packUrl = utils.json.optionalGet(res.body, "$.url");
            if (
                utils.json.optionalGet(res.body, "$.ready") === true &&
                typeof packUrl === "string" && packUrl !== ""
            ) {
                // the one answer Pressfront prices: settle it (billed)
                return { kind: "COMPLETED", httpStatus: 200, output: res.body };
            }
            const reason = utils.json.optionalGet(res.body, "$.reason");
            const why = typeof reason === "string" && reason !== ""
                ? reason
                : "no evidence pack";
            if (
                utils.json.optionalGet(res.body, "$.demo") === true ||
                utils.json.optionalGet(res.body, "$.sample") === true
            ) {
                // Pressfront says no pack will come for this trace
                return {
                    kind: "COMPLETED",
                    httpStatus: 409,
                    providerHttpStatus: 200,
                    output: { error: "no_pack", message: why },
                };
            }
            if (utils.json.optionalGet(res.body, "$.status") === "failed") {
                return {
                    kind: "COMPLETED",
                    httpStatus: 503,
                    providerHttpStatus: 200,
                    output: {
                        error: "pack_failed",
                        message: "The evidence pack is not ready: " + why +
                            ". Nothing is charged. Ask again later.",
                    },
                };
            }
            return { kind: "RUNNING", state: { externalRunId: url } };
        },
        poll: async ({ data, utils, logger }) => {
            const url = data.lifecycle.state.externalRunId;
            if (url === undefined) {
                throw Object.assign(
                    new Error(
                        "pressfront evidence pack poll without its url in state",
                    ),
                    { retriable: false },
                );
            }
            const res = await utils.http({ method: "GET", url });
            if (
                res.status === 429 || res.status === 500 ||
                res.status === 502 || res.status === 503 || res.status === 504
            ) {
                // the READ failed, not the pack: keep polling
                logger.warn("pressfront evidence pack read transient", {
                    status: res.status,
                });
                return { kind: "RUNNING", pollAfterMs: 30_000 };
            }
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const packUrl = utils.json.optionalGet(res.body, "$.url");
            if (
                utils.json.optionalGet(res.body, "$.ready") === true &&
                typeof packUrl === "string" && packUrl !== ""
            ) {
                return { kind: "COMPLETED", httpStatus: 200, output: res.body };
            }
            const reason = utils.json.optionalGet(res.body, "$.reason");
            const why = typeof reason === "string" && reason !== ""
                ? reason
                : "no evidence pack";
            if (
                utils.json.optionalGet(res.body, "$.demo") === true ||
                utils.json.optionalGet(res.body, "$.sample") === true
            ) {
                return {
                    kind: "COMPLETED",
                    httpStatus: 409,
                    providerHttpStatus: 200,
                    output: { error: "no_pack", message: why },
                };
            }
            if (utils.json.optionalGet(res.body, "$.status") === "failed") {
                return {
                    kind: "COMPLETED",
                    httpStatus: 503,
                    providerHttpStatus: 200,
                    output: {
                        error: "pack_failed",
                        message: "The evidence pack is not ready: " + why +
                            ". Nothing is charged. Ask again later.",
                    },
                };
            }
            return { kind: "RUNNING" };
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            // $9.99 per pack handed over ready (pressfront.co/developers)
            consumes: { credit: "default", amount: 9.99 },
            label: "evidence pack",
        },
    },
});
