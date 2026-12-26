import { defineProvider, presets } from "@shared/core";

/**
 * Skael API (api.skael.de) — German company data for agents: Skael's own
 * mirror of the German commercial register (Handelsregister) behind a
 * search, a typeahead and a company profile, plus SMTP-level email
 * verification. JSON over HTTPS against `https://api.skael.de`, bearer auth
 * with an organization API key (`eak_…`). OpenAPI 3.1:
 * https://api.skael.de/openapi.json.
 *
 * ONE RUN SHAPE FOR EVERY ENDPOINT. Each endpoint here is an "enrichment":
 * `POST /api/enrichments/<type>` creates it, `GET /api/enrichments/{id}`
 * reads it. Skael documents three modes on the same route (sync, async
 * polling, webhook). This connector always submits with `async: true` and
 * polls, for two measured reasons (live drill, 2026-12-26):
 *
 *   - Only the GET carries the receipt. The synchronous answer omits
 *     `credits_cost`; the async read of the same enrichment carries it.
 *   - A synchronous call without `wait_time` (or above 60 s) is STREAMED:
 *     status 200 and a newline go out at once, the JSON body follows. A
 *     failed lookup then still reads as 200.
 *
 * So `lifecycle.start` submits with `async: true` and an `Idempotency-Key`
 * derived from the host-stable run id (Skael replays the original
 * enrichment for the same key and body within 24 hours and does not charge
 * twice), and `lifecycle.poll` long-polls the read route. The lifecycle is
 * on the PROVIDER because every endpoint has this shape.
 *
 * TERMINAL STATES. `status` is one of queued, processing, waiting,
 * completed, failed, timeout. `completed` settles. `failed` ends the run as
 * a provider error: Skael answers a failed enrichment with 422 on some
 * reads and with 200 on others (both measured), so a 200 `failed` is
 * lifted to 422, Skael's own documented status for it. Every other status
 * keeps polling.
 *
 * BILLING — THE RECEIPT SETTLES EVERY RUN. The read carries
 * `credits_cost`, what Skael charged for this enrichment in Skael credits
 * (€1 buys 1,000; https://api.skael.de/en/pricing). Many lookups are free
 * when nothing is found (a register miss settles `credits_cost: 0`), and
 * nothing visible in the output says which, so the receipt is both the
 * evidence and the claim: provider-level `usage.evidence` counts it,
 * `usage.consolidate` claims it and plucks it out of the payload. RATES
 * appear only in each endpoint's `usage.estimate`, the pre-run ceiling from
 * the OpenAPI `x-credits` card (read 2026-12-26).
 */
export default defineProvider({
    name: "skael",
    meta: {
        displayName: "Skael API",
        summary:
            "German company data: commercial register search and profiles, plus email verification.",
        description: "Skael API is a German company data API. It searches " +
            "Skael's own mirror of the German commercial register " +
            "(Handelsregister: HRB, HRA, PR, GnR, VR) by name, place, " +
            "court, legal form, life and insolvency status, business " +
            "purpose, roles, registered capital and WZ industry code, " +
            "resolves a company name as you type, and returns a company's " +
            "register profile: legal name and form, register court and " +
            "number, address, capital, representatives, purpose, former " +
            "names and insolvency status. It also verifies email " +
            "addresses at the SMTP level, with catch-all and role-address " +
            "flags. Reach for it whenever an agent needs facts about a " +
            "company registered in Germany or wants to know whether an " +
            "address takes mail before writing to it.",
        homepageUrl: "https://api.skael.de/en",
        docsUrl: "https://api.skael.de/docs/api-guide",
        categories: ["company-enrichment"],
        notes: [
            "Register data is a German register mirror: companies outside " +
            "Germany are not covered. Companies are identified by a " +
            "canonical id `DE-{REGISTER_TYPE}-{COURT_CODE}-{REGISTER_NUMBER}` " +
            "(e.g. `DE-HRB-D2601-237558`), which the search and the " +
            "typeahead return and the profile reads.",
            "Skael answers a validation error with 422 `{message, " +
            "errors}`, a missing or invalid key with 401, an empty " +
            "balance with 402 and a rate limit with 429 `{message}`. On " +
            "the submit, each settles as a provider error with zero " +
            "usage. On the read, 408, 429 and 5xx keep the run open, and " +
            "the run can still settle a nonzero receipt.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.skael.de" },
    /** The submit answers at once; the read long-polls for up to 10 s, so a
     *  request may take that long. Register lookups settle in seconds
     *  (measured 2026-12-26: under one second from the mirror); a live
     *  fallback to the official register portal and SMTP verification can
     *  take longer, which the two-minute run budget covers. */
    timeouts: { requestMs: 30_000, runMs: 120_000, pollMs: 1_000 },
    lifecycle: {
        start: async ({ data, utils }) => {
            const input = data.input.body;
            const body = typeof input === "object" && input !== null &&
                    !Array.isArray(input)
                ? { ...input, async: true }
                : { async: true };
            const res = await utils.request({
                body,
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
            if (typeof id !== "number" && typeof id !== "string") {
                throw new Error("Skael did not return an enrichment id");
            }
            const state = { externalRunId: String(id) };
            // An idempotent replay can answer with the finished enrichment.
            const status = utils.json.optionalGet(res.body, "$.status");
            const receipt = utils.json.optionalGet(
                res.body,
                "$.credits_cost",
            );
            if (status === "completed" && typeof receipt === "number") {
                return {
                    kind: "COMPLETED",
                    httpStatus: 200,
                    output: res.body,
                    state,
                };
            }
            return { kind: "RUNNING", state };
        },
        poll: async ({ data, utils }) => {
            const id = data.lifecycle.state.externalRunId;
            if (id === undefined) {
                throw Object.assign(
                    new Error("skael poll without an enrichment id"),
                    { retriable: false },
                );
            }
            const res = await utils.http({
                method: "GET",
                path: "/api/enrichments/" + encodeURIComponent(id),
                queryParams: { wait: "true", wait_time: "10" },
            });
            if (res.status === 202) return { kind: "RUNNING" };
            if (res.status === 408 || res.status === 429 || res.status >= 500) {
                // The READ failed while the enrichment keeps running (and is
                // charged when it completes): hold the run open. Skael sends
                // `Retry-After` in seconds; honored as sent (floor 1 s), the
                // engine caps the sleep to the remaining run budget.
                const after = Number(res.headers["retry-after"]);
                const pollAfterMs = Number.isFinite(after) && after > 0
                    ? Math.max(after * 1000, 1_000)
                    : 5_000;
                return { kind: "RUNNING", pollAfterMs };
            }
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const status = utils.json.optionalGet(res.body, "$.status");
            if (status === "completed") {
                return { kind: "COMPLETED", httpStatus: 200, output: res.body };
            }
            if (status === "failed") {
                return {
                    kind: "COMPLETED",
                    httpStatus: 422,
                    providerHttpStatus: res.status,
                    output: res.body,
                };
            }
            // queued, processing, waiting, timeout, or a status outside the
            // contract: settling would bill work that is not done.
            return { kind: "RUNNING" };
        },
    },
    usage: {
        credits: {
            default: {
                label: "Skael credits",
                description: "Skael credits; €1 buys 1,000 " +
                    "(https://api.skael.de/en/pricing). Every enrichment " +
                    "reports what it drew as `credits_cost`.",
            },
        },
        /** THE RECEIPT IS THE EVIDENCE: every doc here is a leaf PER_UNIT in
         *  CREDIT units, so the count is `credits_cost` and a ZERO receipt
         *  (nothing found) settles zero. An absent receipt counts nothing. */
        evidence: ({ data, utils }) => {
            if (data.usage.model.kind !== "PER_UNIT") return { counts: {} };
            const cost = utils.json.optionalNum(data.output, "$.credits_cost");
            return {
                counts: cost === undefined
                    ? {}
                    : { [data.usage.model.unit]: cost },
            };
        },
        /** THE VENDOR'S OWN CLAIM (design D27): the same receipt, lifted out
         *  of the payload. */
        consolidate: ({ data, utils }) => {
            const { value, rest } = utils.json.pluck(
                data.output,
                "$.credits_cost",
            );
            return {
                credits: {
                    ...(typeof value === "number" ? { default: value } : {}),
                },
                output: rest,
            };
        },
    },
    output: {
        /** Skael's error shapes → `{message, error_code?, raw}`: a failed
         *  enrichment carries `error_message`; validation, auth, balance and
         *  rate-limit answers carry `message` (and a machine `code` such as
         *  `search_slot_unavailable` where Skael sets one). */
        fromError: ({ data, utils }) => {
            const failure = utils.json.optionalGet(
                data.output,
                "$.error_message",
            );
            const message = utils.json.optionalGet(data.output, "$.message");
            const code = utils.json.optionalGet(data.output, "$.code");
            return {
                message: typeof failure === "string" && failure !== ""
                    ? failure
                    : typeof message === "string" && message !== ""
                    ? message
                    : "Skael API error",
                ...(typeof code === "string" ? { error_code: code } : {}),
                raw: data.output,
            };
        },
    },
});
