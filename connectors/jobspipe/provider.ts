import { z } from "zod";
import { defineProvider, presets } from "@shared/core";

/**
 * JobsPipe (jobspipe.dev) — job postings from 60+ job boards, applicant
 * tracking systems and public employment services, normalized into one
 * schema, plus the companies behind them, labour-market insights, US WARN
 * layoff notices, contact lookups and job-application helpers. 38
 * synchronous endpoints against `https://api.jobspipe.dev/v1`, bearer auth,
 * billed in JobsPipe credits (one pool).
 *
 * THE RATE CARD (JobsPipe's API reference, docs.jobspipe.dev, read
 * 2026-12-21, and the credits JobsPipe charged Monid's production calls
 * the same day), per endpoint in credits: the job search 1 per job, the
 * company searches 3 per company, layoffs 1 per notice, the apply queue 1
 * per queued job, application answers 2 per question the model answers with
 * a draft or a choice, work emails 25 per email found, phones 199 per phone
 * found, verified addresses 3 per new verdict, people 45 per person; and
 * flat prices per call: agentic search 20, aggregate 5, stack scan 5, the company pages, lookups, stacks, technologies and
 * insights 3, the application form 1. Seven endpoints are free. Every
 * paid model is PER_UNIT · RESULT, a flat price included (a call counted
 * 1 or 0): PER_CALL always bills a successful call, and JobsPipe charges
 * nothing for a job, company or notice already returned to the account
 * this calendar month (UTC), a cached answer, an empty answer or an error.
 *
 * SETTLEMENT: the credits JobsPipe says it charged win (design D27). The
 * receipt is the first whole number of 0 or more among
 * `metadata.credits_charged` (the search family, and the company page,
 * changes, lookup and technologies), a top-level `credits_charged`
 * (contacts, benchmark) and the `X-Credits-Charged` header (apply's form,
 * queue and answers), which `lifecycle.start` keeps in state. `consolidate` claims it; each endpoint's `evidence` counts the
 * receipt in its own unit (credits ÷ the unit's price) so the fold agrees,
 * and, when no receipt came, applies the endpoint's documented rule. A
 * receipt of 0 (everything already paid this month) is pruned by the
 * engine and the fold counts 0, so the call is free.
 *
 * WHAT A CALLER NEVER SEES (`lifecycle.start`, `consolidate`): what
 * JobsPipe says about Monid's account. 401, 402, 403, and a 503 from the
 * contact lookups, answer 503 `provider_unavailable` with the vendor
 * status kept; every 429 answers a neutral body with the wait in seconds;
 * the receipt, the account's balance and allowance, and which rows the
 * account had already paid for are taken out of the answer.
 */
export default defineProvider({
    name: "jobspipe",
    meta: {
        displayName: "JobsPipe",
        summary: "Job postings from 60+ job boards and ATSs in one schema, " +
            "with companies, insights, layoffs and contacts.",
        description: "Job postings from 60+ job boards, applicant tracking " +
            "systems and public employment services, deduplicated and " +
            "normalized into one schema with salaries, seniority, " +
            "occupation, skills and technologies. Search jobs by filters or " +
            "in plain words, see which companies are hiring and how that " +
            "changes, look up companies and their tech stacks, read " +
            "labour-market insights and US layoff notices, find work " +
            "emails, phones and people, and draft job applications. A job " +
            "is charged once a calendar month, however often it comes back. " +
            "Skills from ESCO, seniority from O*NET, places from GeoNames, " +
            "CC BY 4.0.",
        homepageUrl: "https://jobspipe.dev",
        docsUrl: "https://docs.jobspipe.dev",
        categories: [
            "jobs",
            "company-enrichment",
            "compensation",
            "people-enrichment",
        ],
        notes: [
            "A non-2xx answer is JobsPipe's `{error, message?}` body, at " +
            'zero usage. A 429 answers `{error: "rate_limited", message, ' +
            "retry_after_seconds}`, or `lookups_busy` when other contact " +
            "lookups hold the provider's credits; a 503 " +
            "`provider_unavailable` means the provider cannot serve the " +
            "call right now.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.jobspipe.dev/v1" },
    // the slowest calls (20+ contact lookups, an agentic search, a
    // rendered stack scan) take tens of seconds; 90 s keeps them inside
    // a synchronous run
    timeouts: { requestMs: 90_000, runMs: 90_000 },
    lifecycle: {
        /** The `X-Credits-Charged` receipt of a 2xx, for `consolidate` and
         *  `evidence` (the cloro shape). */
        state: z.strictObject({
            creditsCharged: z.number().int().nonnegative().optional(),
        }),
        /** The default relay, with what JobsPipe says about Monid's
         *  account rewritten (the tako shape). A 401, 402 or 403 (key,
         *  plan, credits), or a 503 from `/enrich/*` (contact lookups
         *  paused on the account), answers 503 with a neutral body and
         *  the vendor status kept: passed through, a 401 would read as the
         *  caller's own key and a 402 carries checkout links. Every 429
         *  answers a neutral body, as the vendor's names the account's
         *  concurrency and quota: the wait is the body's
         *  `retry_after_seconds`, else Retry-After in seconds, else 2. A
         *  2xx contact lookup whose items JobsPipe refused on the account
         *  is logged here; `fromResponse` answers those items as plain
         *  errors. */
        start: async ({ data, utils, logger }) => {
            const res = await utils.request();
            const body = res.body;
            const path = data.request.url
                .replace(/^https?:\/\/[^/]+\/v1/, "")
                .replace(/\?.*$/, "");
            if (
                res.status === 401 || res.status === 402 ||
                res.status === 403 ||
                (res.status === 503 && path.startsWith("/enrich/"))
            ) {
                logger.error(
                    "JobsPipe refused Monid's account (401/403 key, 402 " +
                        "credits, 503 contact lookups): answered as " +
                        "provider_unavailable, zero usage",
                    { apiPath: path, providerHttpStatus: res.status },
                );
                return {
                    kind: "COMPLETED",
                    httpStatus: 503,
                    providerHttpStatus: res.status,
                    output: {
                        error: "provider_unavailable",
                        message: "The provider is temporarily unavailable. " +
                            "Please try again later.",
                    },
                };
            }
            const isObject = body !== null && typeof body === "object" &&
                !Array.isArray(body);
            if (res.status === 429) {
                const header = res.headers["retry-after"];
                const fromBody = isObject
                    ? body.retry_after_seconds
                    : undefined;
                const wait = isObject && "retry_after_seconds" in body
                    ? typeof fromBody === "number" &&
                            Number.isFinite(fromBody) && fromBody > 0
                        ? Math.ceil(fromBody)
                        : 2
                    : header !== undefined &&
                            /^\d+(\.\d+)?$/.test(header.trim()) &&
                            Number(header) > 0
                    ? Math.ceil(Number(header))
                    : 2;
                if (isObject && body.error === "credits_in_use") {
                    logger.warn(
                        "JobsPipe credits_in_use: other lookups hold the " +
                            "credits left on Monid's account",
                        { apiPath: path },
                    );
                    return {
                        kind: "COMPLETED",
                        httpStatus: 429,
                        output: {
                            error: "lookups_busy",
                            message: "Contact lookups are busy right now. " +
                                "Nothing was charged. Try again in " +
                                `${wait} seconds.`,
                            retry_after_seconds: wait,
                        } as typeof body,
                    };
                }
                return {
                    kind: "COMPLETED",
                    httpStatus: 429,
                    output: {
                        error: "rate_limited",
                        message: "The provider is busy with other requests " +
                            "right now. Nothing was charged. Try again in " +
                            `${wait} seconds.`,
                        retry_after_seconds: wait,
                    } as typeof body,
                };
            }
            const results = isObject ? body.results : undefined;
            if (
                (path === "/enrich/email" || path === "/enrich/phone") &&
                Array.isArray(results)
            ) {
                const refused = results.filter((item) =>
                    item !== null && typeof item === "object" &&
                    !Array.isArray(item) &&
                    (item.status === "insufficient_credits" ||
                        (item.status === "error" &&
                            item.message !== undefined))
                ).length;
                if (refused > 0) {
                    logger.error(
                        "JobsPipe refused Monid's account on items of a " +
                            "contact lookup (insufficient_credits, or " +
                            "lookups paused): answered as error items, not " +
                            "charged",
                        { apiPath: path, refusedItems: refused },
                    );
                }
            }
            const raw = res.headers["x-credits-charged"];
            const creditsCharged = res.status >= 200 && res.status < 300 &&
                    isObject && raw !== undefined &&
                    /^\d+$/.test(raw.trim())
                ? Number(raw.trim())
                : undefined;
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: body,
                ...(creditsCharged !== undefined
                    ? { state: { data: { creditsCharged } } }
                    : {}),
            };
        },
    },
    usage: {
        /** ONE pool: JobsPipe credits. The broker card prices a credit;
         *  each endpoint's `consumes.amount` is the credits of one unit. */
        credits: { default: { label: "JobsPipe credits" } },
        /** The vendor's own claim (design D27): the first whole receipt of
         *  0 or more (a malformed one is no receipt). A FREE doc never
         *  claims. The output loses the receipts and the account fields
         *  of `metadata` on every endpoint, so an endpoint that owns its
         *  `fromResponse` need not repeat them. */
        consolidate: ({ data, utils }) => {
            const body = data.output;
            if (
                body === null || typeof body !== "object" ||
                Array.isArray(body)
            ) return { credits: {} };
            const receipt = [
                utils.json.optionalGet(body, "$.metadata.credits_charged"),
                utils.json.optionalGet(body, "$.credits_charged"),
                utils.json.optionalGet(
                    data.lifecycle?.state ?? null,
                    "$.data.creditsCharged",
                ),
            ].find((v) =>
                typeof v === "number" && Number.isInteger(v) && v >= 0
            );
            const rest = Object.fromEntries(
                Object.entries(body).filter(([key]) =>
                    key !== "credits_charged"
                ),
            );
            const metadata = rest.metadata;
            return {
                credits: {
                    ...(typeof receipt === "number" &&
                            data.usage.model.kind !== "FREE"
                        ? { default: receipt }
                        : {}),
                },
                output: metadata !== null && typeof metadata === "object" &&
                        !Array.isArray(metadata)
                    ? {
                        ...rest,
                        metadata: Object.fromEntries(
                            Object.entries(metadata).filter(([key]) =>
                                ![
                                    "credits_charged",
                                    "credits_remaining",
                                    "credits_allowance",
                                    "jobs_already_paid",
                                    "technologies_credits_charged",
                                    "technologies_already_paid",
                                    "companies_already_paid",
                                    "notices_already_paid",
                                ].includes(key)
                            ),
                        ),
                    }
                    : rest,
            };
        },
    },
});
