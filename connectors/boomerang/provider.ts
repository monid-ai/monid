import { defineProvider, presets } from "@shared/core";

/**
 * Boomerang (theboomerang.co) — B2B lead data: LinkedIn person and company
 * profile enrichment, work-email finding (from a name and company domain,
 * or from a LinkedIn profile URL) and mobile-number finding. One host
 * (`https://app.theboomerang.co`, paths carry `/api/v1`), one key
 * (`Authorization: Bearer bm_…`).
 *
 * ONE EXECUTION SHAPE, ASYNC: every doc submits a single lookup to
 * `POST /requests/single` (201 `{id, status: "In queue"}` at once) and polls
 * `GET /requests/{id}` until `status` is final — `Completed` (a hit OR a
 * miss: `found` says which) or `Issue` (the lookup failed). Profiles and
 * mobile lookups settle in ~15-60 s; email lookups verify against mail
 * servers and can take minutes (p50 ~80 s, long tail ~20 min), so the two
 * email docs widen `runMs`. Each doc's `input.toRequest` pins the request
 * `type` and the `options` that select its job; the lifecycle below is
 * shared by all five.
 *
 * Billing: Boomerang's meter is denominated in US dollars (1 credit =
 * USD 1, list price), charged ONLY when a record is found — a miss and an
 * `Issue` settle at zero. Every finished lookup reports its own charge as
 * `creditsUsed`, so ONE provider consolidate lifts that claim; each doc's
 * model pins the list rate the claim is cross-checked against (published
 * live, unauthenticated, at GET /api/v1/pricing).
 */
export default defineProvider({
    name: "boomerang",
    meta: {
        displayName: "Boomerang",
        summary:
            "LinkedIn profile and company enrichment, work emails, and mobile numbers — charged only when found.",
        description: "Boomerang (theboomerang.co) — B2B lead data for " +
            "agents: enrich a LinkedIn member profile (name, headline, " +
            "location, positions, education, skills) or a LinkedIn company " +
            "page (domain, size, industry, headquarters, specialties), find " +
            "a person's work email from their name and company domain or " +
            "from their LinkedIn URL, and find a person's mobile number " +
            "from their LinkedIn URL. Every lookup is charged only when a " +
            "record is found; a miss is free. Lookups are asynchronous " +
            "(profiles and phones in about a minute, emails sometimes " +
            "several minutes while the address is verified).",
        homepageUrl: "https://theboomerang.co",
        docsUrl: "https://app.theboomerang.co/docs/api",
        categories: ["people-enrichment", "linkedin"],
        notes: [
            "A lookup that finds nothing completes successfully with " +
            "found 0 and an empty record, and is not charged.",
            "Input URLs are validated by Boomerang: a malformed or " +
            "non-LinkedIn URL is refused with HTTP 400 before any lookup " +
            "runs, and nothing is charged.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://app.theboomerang.co/api/v1" },
    // Profiles and mobile lookups: p50 31-50 s, max seen ~105 s
    // (2026-11-18 / 2026-11-20). The email docs override runMs/pollMs.
    timeouts: { requestMs: 60_000, runMs: 600_000, pollMs: 10_000 },
    usage: {
        /** THE credit system (design D26): Boomerang bills in US dollars
         *  (1 credit = USD 1 list), one pool for every doc. */
        credits: { default: { label: "US dollars" } },
        /** The vendor's OWN claim (design D27): a finished lookup reports
         *  what it charged as `creditsUsed` (0 on a miss or an Issue).
         *  Lifted out in one motion; the entry is OMITTED when the field is
         *  not a number (never `?? 0`) so the derived fold settles instead.
         *  The same motion drops the two signed download links
         *  (`outputUrl`, `outputJsonUrl` + its expiry): they are the
         *  ACCOUNT HOLDER's storage links — every buyer shares one
         *  Boomerang account — and `outputJson` already carries the
         *  record. */
        consolidate: ({ data, utils }) => {
            const used = utils.json.pluck(data.output, "$.creditsUsed");
            return {
                credits: {
                    ...(typeof used.value === "number"
                        ? { default: used.value }
                        : {}),
                },
                output: utils.json.omit(used.rest, [
                    "outputUrl",
                    "outputJsonUrl",
                    "outputUrlExpiresAt",
                ]),
            };
        },
    },
    output: {
        /** Boomerang's pipeline bookkeeping rides inside each record
         *  (internal order/request ids and queue timings). They identify
         *  nothing a buyer can use and describe our shared account, so
         *  they do not travel. A no-op where absent; cannot touch a bill
         *  (`usage` settles on the RAW envelope, before this hook). */
        fromResponse: ({ data, utils }) =>
            utils.json.omit(data.output, [
                "api_id",
                "order_id",
                "order_request_id",
                "request_id",
                "child_request_id",
                "queue_wait_time",
                "request_total_time",
            ]),
    },
    lifecycle: {
        /**
         * START — submit the doc's request (`toRequest` already pinned
         * `type` and the job `options`) with an `Idempotency-Key` derived
         * from the HOST-STABLE run id: a retried start tick replays the
         * original lookup (200 + the same `id`) instead of buying a second
         * one. Boomerang holds a key for 24 hours; a repeat that arrives
         * while the first submit is still being accepted answers 409
         * `IDEMPOTENCY_IN_PROGRESS`, which is transient — thrown so the
         * host retries the tick. Every other non-2xx is DATA (zero-billed).
         */
        start: async ({ data, utils }) => {
            const res = await utils.request({
                headers: { "Idempotency-Key": "monid-" + data.run.runId },
            });
            if (
                res.status === 409 &&
                utils.json.optionalGet(res.body, "$.error.code") ===
                    "IDEMPOTENCY_IN_PROGRESS"
            ) {
                throw new Error(
                    "boomerang submit still in progress for this run",
                );
            }
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const id = utils.json.optionalGet(res.body, "$.id");
            if (typeof id !== "string" || id === "") {
                return {
                    kind: "COMPLETED",
                    httpStatus: 502,
                    providerHttpStatus: res.status,
                    output: res.body,
                };
            }
            return { kind: "RUNNING", state: { externalRunId: id } };
        },
        /**
         * POLL — `GET /api/v1/requests/{id}` (free). `utils.http({path})`
         * resolves against the request ORIGIN, so the path repeats the
         * `/api/v1` prefix. 429 and 5xx are not answers (ask again;
         * `runMs` bounds the wait). `Completed` is the answer, hit or
         * miss. `Issue` is a failed lookup Boomerang does not charge for —
         * synthesized as a 502 so the engine zero-bills it.
         */
        poll: async ({ data, utils }) => {
            const id = data.lifecycle.state.externalRunId;
            if (id === undefined) {
                throw Object.assign(
                    new Error("boomerang poll without externalRunId in state"),
                    { retriable: false },
                );
            }
            const res = await utils.http({
                method: "GET",
                path: "/api/v1/requests/" + encodeURIComponent(id),
            });
            if (res.status === 429 || res.status >= 500) {
                return { kind: "RUNNING" };
            }
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const status = utils.json.optionalGet(res.body, "$.status");
            if (status === "Completed") {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            if (status === "Issue") {
                return {
                    kind: "COMPLETED",
                    httpStatus: 502,
                    providerHttpStatus: res.status,
                    output: res.body,
                };
            }
            return {
                kind: "RUNNING",
                state: {
                    externalRunId: id,
                    ...(typeof status === "string" ? { stage: status } : {}),
                },
            };
        },
        // No `stop`: a submitted Boomerang lookup cannot be cancelled. It
        // finishes on its own and is charged only if it finds a record.
    },
});
