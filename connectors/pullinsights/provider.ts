import { defineProvider, presets } from "@shared/core";

/**
 * Pull Insights (pullinsights.dev): company and person research.
 *
 * Every request is an asynchronous job on one vendor route, so the lifecycle
 * lives once here and each endpoint is data: its `input.toRequest` names the
 * job type and price ceiling.
 *   - start: POST /v1/jobs. `idempotency_key` derives from the host-stable run
 *     id, so a retried start returns the same job instead of charging twice.
 *   - poll: GET /v1/jobs/{id}. The vendor refunds a job that found nothing,
 *     failed or was cancelled; those settle as synthesized non-2xx statuses so
 *     the caller is billed nothing either.
 *   - stop: POST /v1/jobs/{id}/cancel. The vendor cancels queued jobs only; a
 *     job already running reports UNRESOLVED.
 */
export default defineProvider({
    name: "pullinsights",
    meta: {
        displayName: "Pull Insights",
        summary: "Org charts, company and person research for AI agents.",
        description:
            "Org chart and organization charts, company research and " +
            "person research for AI agents: reporting lines, company " +
            "overviews and professional profiles. Requests run as jobs; one " +
            "that finds nothing costs nothing.",
        homepageUrl: "https://pullinsights.dev",
        docsUrl: "https://pullinsights.dev/docs/insights/",
        categories: ["company-enrichment"],
        notes: [
            "Runs asynchronously; most finish within a minute.",
            "A request that finds no data, fails or times out costs nothing.",
            "Stored results may be up to 90 days old.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://account.pullinsights.dev" },
    timeouts: { requestMs: 30_000, runMs: 960_000, pollMs: 5_000 },
    lifecycle: {
        start: async ({ data, utils }) => {
            const submit = {
                body: Object.assign({}, data.input.body, {
                    idempotency_key: "monid-" + data.run.runId,
                }),
            };
            let res = await utils.request(submit);
            // rate limited: wait our turn (same idempotency key, so a
            // repeat can never charge twice)
            for (let tries = 0; tries < 3 && res.status === 429; tries++) {
                const after = Number(res.headers["retry-after"]) || 15;
                await utils.sleep(Math.min(30, Math.max(1, after)) * 1000);
                res = await utils.request(submit);
            }
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    // our own wording: the vendor's error text stays internal
                    output: {
                        error: {
                            code: "request_failed",
                            message: res.status === 400 || res.status === 422
                                ? "The request was not accepted. Check the input."
                                : "The request could not be completed. Try again later.",
                        },
                    },
                };
            }
            const jobId = utils.json.optionalGet(res.body, "$.job_id");
            if (typeof jobId !== "string" || jobId === "") {
                throw Object.assign(
                    new Error("Pull Insights submit returned no job id"),
                    { retriable: false },
                );
            }
            return { kind: "RUNNING", state: { externalRunId: jobId } };
        },
        poll: async ({ data, utils }) => {
            const jobId = data.lifecycle.state.externalRunId;
            if (jobId === undefined) {
                throw Object.assign(
                    new Error("pullinsights poll without externalRunId"),
                    { retriable: false },
                );
            }
            const res = await utils.http({
                method: "GET",
                path: "/v1/jobs/" + encodeURIComponent(jobId),
            });
            if (res.status === 429) {
                return { kind: "RUNNING", pollAfterMs: 30_000 };
            }
            // 5xx: retry, the job may still finish and be charged
            if (res.status >= 500) {
                throw new Error("Pull Insights is temporarily unavailable");
            }
            // any other refusal will not change by asking again
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    providerHttpStatus: res.status,
                    output: {
                        error: {
                            code: "request_failed",
                            message:
                                "The request could not be completed. Try again later.",
                        },
                    },
                };
            }
            const status = utils.json.optionalGet(res.body, "$.status");
            if (status === "accepted" || status === "running") {
                return {
                    kind: "RUNNING",
                    state: { externalRunId: jobId, stage: status },
                };
            }
            const found = utils.json.optionalGet(res.body, "$.data_found");
            const result = utils.json.optionalGet(res.body, "$.result");
            if (
                status === "completed" && found === true &&
                result !== null && typeof result === "object" &&
                !Array.isArray(result)
            ) {
                // internal bookkeeping the caller cannot use: top level only
                const output = Object.assign({}, result);
                delete output.sources;
                delete output.graph;
                delete output.continuation_token;
                delete output.warnings;
                delete output.backup;
                // a person's current roles live under contact_data: keep
                // those, never the contact details beside them
                const person = utils.json.optionalGet(output, "$.data.person");
                if (
                    person !== null && typeof person === "object" &&
                    !Array.isArray(person) && person.contact_data !== undefined
                ) {
                    const roles = utils.json.optionalGet(
                        person,
                        "$.contact_data.contact_current_experiences",
                    );
                    output.data = Object.assign({}, output.data, {
                        person: Object.assign({}, person, {
                            contact_data: {
                                contact_current_experiences: roles ?? [],
                            },
                        }),
                    });
                }
                // records carry where they came from (source tags, schema
                // ids, hosted logo links): the caller has no use for any of it
                const clean = (value: unknown, key: string): unknown => {
                    if (Array.isArray(value)) {
                        return value.map((item) => clean(item, key));
                    }
                    if (value === null || typeof value !== "object") {
                        return value;
                    }
                    const out: Record<string, unknown> = {};
                    for (const [name, item] of Object.entries(value)) {
                        if (name.endsWith("logo_url")) continue;
                        if (key === "source" && name === "provider") continue;
                        if (
                            key === "meta" &&
                            (name === "schema" || name === "sources")
                        ) continue;
                        out[name] = clean(item, name);
                    }
                    return out;
                };
                return {
                    kind: "COMPLETED",
                    httpStatus: 200,
                    providerHttpStatus: res.status,
                    output: clean(output, "") as typeof output,
                    // what the vendor kept after any refund
                    state: {
                        externalRunId: jobId,
                        data: {
                            charged: (utils.json.optionalNum(
                                res.body,
                                "$.credits_charged",
                            ) ?? 0) -
                                (utils.json.optionalNum(
                                    res.body,
                                    "$.refund_credits",
                                ) ?? 0),
                        },
                    },
                };
            }
            const empty = status === "completed";
            return {
                kind: "COMPLETED",
                httpStatus: empty ? 404 : 502,
                providerHttpStatus: res.status,
                output: {
                    error: {
                        code: empty ? "no_data" : "request_failed",
                        message: empty
                            ? "No data was found for this request."
                            : "The request could not be completed. Try again later.",
                    },
                },
            };
        },
        stop: async ({ data, utils }) => {
            const jobId = data.lifecycle.state.externalRunId;
            if (jobId === undefined) return;
            // no answer and a refusal both leave the job for the host to
            // reconcile
            const unresolved = (reason: string) => ({
                kind: "UNRESOLVED" as const,
                reason,
                state: { externalRunId: jobId },
            });
            try {
                const res = await utils.http({
                    method: "POST",
                    path: "/v1/jobs/" + encodeURIComponent(jobId) + "/cancel",
                    body: {},
                });
                if (res.status < 200 || res.status >= 300) {
                    return unresolved(
                        "cancel returned " + String(res.status),
                    );
                }
            } catch {
                return unresolved("cancel request did not complete");
            }
        },
    },
    usage: {
        credits: { default: { label: "US dollars" } },
        // the vendor's own receipt: 1 credit is $0.10
        consolidate: ({ data, utils }) => {
            const state = data.lifecycle?.state.data;
            const charged = state === undefined
                ? undefined
                : utils.json.optionalNum(state, "$.charged");
            const credits: Record<string, number> = {};
            if (charged !== undefined && charged > 0) {
                credits.default = charged / 10;
            }
            return { credits };
        },
    },
});
