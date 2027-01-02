import { defineProvider, presets } from "@shared/core";

/**
 * Linkup — web search, page fetch and a research agent for AI, over
 * `https://api.linkup.so/v1` with `Authorization: Bearer <key>`.
 *
 * Rate card (https://docs.linkup.so/pages/documentation/platform/pricing,
 * captured 2026-12-23): a flat USD price per call, selected by the request —
 * `depth` × `outputType` on `/search`, `mode` × `renderJs` (+ `schema`) on
 * `/fetch`, `reasoningDepth` on `/research`. Each endpoint models the
 * published table as one line per cell and counts exactly one of them (plus
 * the schema surcharge) from the request. Responses carry no usage meter, so
 * there is no `consolidate` — the derived fold is the bill, and a Linkup
 * price change is a loss until the lines follow it.
 *
 * THE CALLER PAYS WHEN LINKUP CHARGES. Linkup charges a search that finds
 * nothing and a page that comes back nearly empty, so both bill. It charges
 * nothing on an error, and the engine zero-bills every non-2xx envelope.
 *
 * ONE START FOR ALL THREE POSTS (`lifecycle.start` below), because only a
 * lifecycle fn can refuse a body or change a status. `/research` alone adds
 * a poll. Every status not named there is relayed as Linkup sent it.
 */
export default defineProvider({
    name: "linkup",
    meta: {
        displayName: "Linkup",
        summary: "Live web search with sourced answers, page fetch to " +
            "markdown, and cited research.",
        description: "Web search built for AI agents. Search the live web " +
            "at four depths and get pages, a sourced answer or JSON in your " +
            "own shape, read any page or PDF as clean markdown, and run a " +
            "research agent that writes cited reports.",
        homepageUrl: "https://www.linkup.so",
        docsUrl: "https://docs.linkup.so",
        categories: ["web-search", "web-extraction"],
        notes: ["Errors are free."],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.linkup.so/v1" },
    /** Measured 2026-12-24: a deep search at most 13 s, a fetch at most
     *  3.6 s. Linkup charges a call even when the caller hangs up. */
    timeouts: { requestMs: 90_000, runMs: 90_000 },
    input: {
        /** Sends the body as Linkup reads it: a string flag as its boolean,
         *  and a null as an absent field (Linkup's documented default). */
        toRequest: ({ data }) => {
            const flags = [
                "includeSources",
                "includeInlineCitations",
                "includeImages",
                "renderJs",
                "includeRawContent",
                "includeRawHtml",
                "extractImages",
            ];
            return {
                ...data.input,
                body: Object.fromEntries(
                    Object.entries(data.input.body ?? {})
                        .filter(([, value]) => value !== null)
                        .map(([key, value]) => [
                            key,
                            flags.includes(key) && typeof value === "string"
                                ? value.toLowerCase() === "true"
                                : value,
                        ]),
                ),
            };
        },
    },
    lifecycle: {
        /**
         * One POST, then what it means:
         *   - A combination Linkup refuses answers 400 before any call (the
         *     openai preflight: a compiled schema cannot hold a cross-field
         *     rule). It matters most on `/research`, which Linkup charges
         *     when the task is created. If Linkup lifts one of these rules,
         *     its line here must go too.
         *   - 401, 402, 403 and 429 refuse Monid's one Linkup organization,
         *     whatever the caller sent, and Linkup's text names its credits
         *     or budget: a neutral 502, Linkup's status kept as
         *     `providerHttpStatus`, an ERROR log.
         *   - No answer, or a 2xx that is not Linkup's answer (not a JSON
         *     object, or a research task without its id): a 502 and an ERROR
         *     log. Linkup may have charged it and has no idempotency key, so
         *     a lost call is answered here instead of thrown: a thrown
         *     transport failure is retriable, and a retry could pay twice.
         *     The log carries the fields that set the price, because a
         *     zero-billed run has no place to record Monid's own cost, and
         *     the cause of a lost call.
         */
        start: async ({ data, utils, logger }) => {
            const body = data.input.body ?? null;
            const includeDomains = utils.json.optionalGet(
                body,
                "$.includeDomains",
            );
            const fromDate = utils.json.optionalGet(body, "$.fromDate");
            const toDate = utils.json.optionalGet(body, "$.toDate");
            const refused = [
                {
                    when: ["$.structuredOutputSchema", "$.schema"].some(
                        (path) => {
                            const text = utils.json.optionalGet(body, path);
                            if (typeof text !== "string") return false;
                            try {
                                const root = JSON.parse(text);
                                return utils.json.optionalGet(
                                    root,
                                    "$.type",
                                ) !== "object";
                            } catch {
                                return true;
                            }
                        },
                    ),
                    message: "a schema given as text must be the JSON text " +
                        "of an object whose root is of type 'object'",
                },
                {
                    when: utils.json.optionalGet(body, "$.outputType") ===
                            "structured" &&
                        utils.json.optionalGet(
                                body,
                                "$.structuredOutputSchema",
                            ) === undefined,
                    message: "outputType 'structured' requires " +
                        "structuredOutputSchema",
                },
                {
                    // both are YYYY-MM-DD, so text order is date order
                    when: typeof fromDate === "string" &&
                        typeof toDate === "string" && fromDate >= toDate,
                    message: "fromDate must be before toDate",
                },
                {
                    when: utils.json.optionalGet(body, "$.tune") !==
                            undefined &&
                        Array.isArray(includeDomains) &&
                        includeDomains.length > 0,
                    message: "tune cannot be combined with includeDomains",
                },
                {
                    when: utils.json.optionalGet(body, "$.instructions") !==
                            undefined &&
                        utils.json.optionalGet(body, "$.schema") === undefined,
                    message: "instructions requires schema",
                },
            ].find((rule) => rule.when);
            if (refused !== undefined) {
                return {
                    kind: "COMPLETED",
                    httpStatus: 400,
                    output: { code: "INVALID_INPUT", message: refused.message },
                };
            }

            const sent = await utils.request().catch((error) => {
                // Only a call that failed in transit: Linkup may have it.
                if (error?.retriable !== true) throw error;
                // The transport wraps fetch's error, which can hold the real
                // reason (reset, DNS) one cause deeper.
                const cause = error.cause ?? error;
                const texts = [cause.message, cause.cause?.message];
                return {
                    lost: {
                        name: String(cause.name),
                        // fetch quotes a malformed header: never log the key
                        message: texts.filter((text) =>
                            typeof text === "string"
                        )
                            .join(": ").replace(
                                /Bearer [\s\S]*/,
                                "Bearer [redacted]",
                            ),
                        timedOut: ["AbortError", "TimeoutError"].includes(
                            cause.name,
                        ),
                    },
                };
            });
            const res = "lost" in sent ? undefined : sent;
            if (
                res !== undefined && [401, 402, 403, 429].includes(res.status)
            ) {
                logger.error(
                    "Linkup refused Monid's account: check the key, the " +
                        "credits, the budget and the rate limit",
                    {
                        url: data.request.url,
                        status: res.status,
                        error: res.body,
                    },
                );
                return {
                    kind: "COMPLETED",
                    httpStatus: 502,
                    providerHttpStatus: res.status,
                    output: {
                        code: "PROVIDER_UNAVAILABLE",
                        message: "The provider could not run this call " +
                            "right now. You were not charged; try again " +
                            "later.",
                    },
                };
            }
            if (res !== undefined && (res.status < 200 || res.status >= 300)) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }

            const answer = res?.body ?? null;
            const isResearch = data.request.url.endsWith("/research");
            const taskId = utils.json.optionalGet(answer, "$.id");
            const isAnswer = answer !== null && typeof answer === "object" &&
                !Array.isArray(answer);
            const hasTask = typeof taskId === "string" && taskId !== "";
            if (res === undefined || !isAnswer || (isResearch && !hasTask)) {
                logger.error(
                    "Linkup gave no usable answer: the caller is not " +
                        "charged, Monid may be",
                    {
                        url: data.request.url,
                        status: res?.status ?? 0,
                        // Linkup may charge a call that timed out, not one
                        // that never connected
                        ...("lost" in sent ? { error: sent.lost } : {}),
                        price: {
                            ...utils.json.pick(body, [
                                "$.depth",
                                "$.outputType",
                                "$.mode",
                                "$.renderJs",
                                "$.reasoningDepth",
                            ]),
                            // a fetch pays for having a schema, whatever it is
                            ...(data.request.url.endsWith("/fetch")
                                ? {
                                    hasSchema: utils.json.optionalGet(
                                        body,
                                        "$.schema",
                                    ) !== undefined,
                                }
                                : {}),
                        },
                    },
                );
                return {
                    kind: "COMPLETED",
                    httpStatus: 502,
                    ...(res !== undefined
                        ? { providerHttpStatus: res.status }
                        : {}),
                    output: {
                        code: "INCOMPLETE_ANSWER",
                        message: "The provider's answer did not arrive in " +
                            "full. You were not charged; send the request " +
                            "again.",
                    },
                };
            }
            if (isResearch && hasTask) {
                return { kind: "RUNNING", state: { externalRunId: taskId } };
            }
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: answer,
            };
        },
    },
    usage: {
        /** THE credit system (design D26): Linkup publishes flat per-call
         *  prices in US dollars, so the pool is US dollars — pinned vendor
         *  unit prices, re-audited on repricing (the exa/apify posture). */
        credits: { default: { label: "US dollars" } },
    },
});
