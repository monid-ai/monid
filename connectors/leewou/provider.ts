import { defineProvider, presets } from "@shared/core";
import { z } from "zod";

/**
 * Leewou (leewou.com) — creator data for Instagram, TikTok and YouTube:
 * search Leewou's creator index with filters on the creator, their content
 * and their audience, read a creator's full report and contact details,
 * and run the analyses brands plan campaigns with (audience overlap,
 * creators behind an email list, reach estimates, purchase intent in
 * comments, brand collaborations). JSON over HTTPS against
 * `https://api.leewou.com/v1`, Bearer auth with an `lw_live_` key.
 * Reference: https://api.leewou.com/docs (OpenAPI 3.1 at
 * https://api.leewou.com/v1/openapi.json).
 *
 * TWO SHAPES behind one host:
 *   - SYNC reads (search, report, contacts, lookup, dictionaries): one
 *     request, one answer. The provider-level lifecycle below makes that
 *     call and relays the vendor's meter.
 *   - JOBS (audience overlap, email lookup, reach estimate, purchase
 *     intent, brand collaborations): a POST that answers with a job, polled
 *     at `GET /v1/jobs/{id}`. Those five endpoints author their own
 *     lifecycle, shared from `schema/job-lifecycle.ts`.
 *
 * Leewou's validation is STRICT on every route: an unknown body field or
 * query parameter is `400 invalid_request`, never ignored. The mirrors are
 * strict objects for the same reason.
 *
 * BILLING — LEEWOU'S RECEIPT SETTLES EVERY RUN. Leewou meters in its own
 * API credits and states what each request cost:
 *   - a sync response carries `X-Credits-Charged` (the free routes carry
 *     none). The lifecycle relays it into state (the cloro pattern);
 *   - a finished job carries `credits_charged` in its body, which the job
 *     lifecycle puts in the same state field.
 * The receipt is the EVIDENCE, not only the claim (the orbit pattern):
 * every billed endpoint is a leaf `PER_UNIT` in `CREDIT` units at 1 Leewou
 * credit each, the count is the receipt, and `usage.consolidate` claims the
 * same number. That is what lets a zero receipt settle zero, and Leewou
 * answers zero often by design: a search page with no creators, a contacts
 * call that finds none, a report already bought for the same creator in
 * the last 30 days, a job reused within its reuse window. A pruned zero
 * claim would otherwise fall back to a fold derived from anything else.
 * An absent receipt counts nothing.
 *
 * RATES appear in one place only, each endpoint's `usage.estimate` (the
 * pre-run ceiling), from Leewou's published card (the `**Cost:**` line of
 * each operation in https://api.leewou.com/docs, checked 2026-12-09):
 * search 1 per creator returned, report 65, contacts 16, audience overlap
 * 40 per creator compared, email lookup 4 per matched email, reach estimate
 * 10, purchase intent 150, brand collaborations 20; lookup and the
 * dictionaries are free. A rate change on Leewou's side moves the settle
 * with it; only the ceiling is pinned.
 *
 * SURFACES NOT IN THIS CONNECTOR, and why:
 *   - `/v1/live/*` (raw platform reads: posts, comments, transcripts…):
 *     the catalog already carries raw social-platform readers.
 *   - `/v1/creators/profile` and `/v1/creators/report/pdf`: the report
 *     carries the profile and every number the PDF shows.
 *   - Lists, exports and `/v1/account/*`: they act on the operator's own
 *     Leewou workspace, shared by every caller of this key.
 */
export default defineProvider({
    name: "leewou",
    meta: {
        displayName: "Leewou",
        summary:
            "Find Instagram, TikTok and YouTube creators and read their audience, stats, pricing and contacts.",
        description: "Leewou is influencer data for agents. Search " +
            "Instagram, TikTok and YouTube creators with filters on the " +
            "creator (followers, engagement, growth, location, bio, " +
            "account type), their content (keywords, topics, hashtags, " +
            "lookalikes) and their audience (country, city, age, gender, " +
            "language, interests). Then read a creator's full report: " +
            "stats, engagement benchmark, growth history, estimated post " +
            "pricing, sponsored posts, lookalikes, and the audience " +
            "breakdown with its credibility, or their public emails and " +
            "links. Compare audiences to avoid paying twice for the same " +
            "followers, find the creators behind a list of emails, " +
            "estimate a post's reach, read purchase intent in comments, " +
            "and see which creators a brand works with. Reach for it " +
            "whenever a task involves finding, vetting or contacting " +
            "influencers.",
        homepageUrl: "https://leewou.com",
        docsUrl: "https://api.leewou.com/docs",
        categories: ["influencers", "instagram", "tiktok", "youtube"],
        notes: [
            "Billed in Leewou credits, by Leewou's own receipt: the " +
            "X-Credits-Charged header on a sync call, credits_charged on " +
            "a finished job. A call that returns nothing billable settles " +
            "at zero.",
            "Validation is strict: an unknown field or query parameter " +
            "answers 400 invalid_request. Errors come back as " +
            "{error: {type, code, message, param, details, request_id}}.",
            "Lookup and the dictionaries are free. Use them to turn names " +
            "into the ids and tags the search filters take.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: {
        baseUrl: "https://api.leewou.com/v1",
        headers: { Accept: "application/json" },
    },
    /** Search answers in 1–5 s and up to ~20 s with exclusions; an
     *  uncached report in 4–10 s (Leewou's "Endpoints at a glance"). The
     *  job endpoints set their own whole-run budgets. */
    timeouts: { requestMs: 60_000, runMs: 90_000 },
    lifecycle: {
        /** ONE state shape for both run shapes: Leewou's receipt. The job
         *  endpoints inherit it with their own phases. */
        state: z.strictObject({
            creditsCharged: z.number().int().nonnegative().optional()
                .describe("What Leewou charged for this request."),
            reused: z.literal(true).optional().describe(
                "Jobs: the submit was answered with a job another request " +
                    "started (`X-Reused-Job: true`), which this request is " +
                    "not charged for.",
            ),
        }),
        start: async ({ utils }) => {
            const response = await utils.request();
            const raw = response.headers["x-credits-charged"];
            const parsed = raw !== undefined && /^\d+$/.test(raw.trim())
                ? Number(raw)
                : undefined;
            const creditsCharged =
                parsed !== undefined && Number.isSafeInteger(parsed)
                    ? parsed
                    : undefined;
            return {
                kind: "COMPLETED",
                httpStatus: response.status,
                output: response.body,
                ...(creditsCharged !== undefined
                    ? { state: { data: { creditsCharged } } }
                    : {}),
            };
        },
    },
    usage: {
        /** THE credit system: Leewou meters in its own API credits. No
         *  dollar rate is pinned here; the conversion is the broker card's
         *  job. */
        credits: {
            default: {
                label: "Leewou credits",
                description: "Leewou API credits: packs of 7,000 for $49, " +
                    "or monthly plans from $99 for 20,000 " +
                    "(https://api.leewou.com/docs, Credits)",
            },
        },
        /** THE RECEIPT IS THE EVIDENCE. Every billed doc is a leaf
         *  `PER_UNIT` in `CREDIT` units, so the count is Leewou's own
         *  receipt and a zero receipt settles zero. Free docs and an absent
         *  receipt count nothing. */
        evidence: ({ data, utils }) => {
            if (data.usage.model.kind !== "PER_UNIT") return { counts: {} };
            const charged = utils.json.optionalNum(
                data.lifecycle?.state ?? null,
                "$.data.creditsCharged",
            );
            return {
                counts: charged === undefined
                    ? {}
                    : { [data.usage.model.unit]: charged },
            };
        },
        /** THE VENDOR'S OWN CLAIM (design D27): the same receipt. A job's
         *  `credits_charged` is lifted out of the payload; a sync call's
         *  receipt was a header, so its payload is unchanged. */
        consolidate: ({ data, utils }) => {
            const charged = data.usage.model.kind === "PER_UNIT"
                ? utils.json.optionalNum(
                    data.lifecycle?.state ?? null,
                    "$.data.creditsCharged",
                )
                : undefined;
            const { value, rest } = utils.json.pluck(
                data.output,
                "$.credits_charged",
            );
            return {
                credits: {
                    ...(charged !== undefined ? { default: charged } : {}),
                },
                ...(value !== undefined ? { output: rest } : {}),
            };
        },
    },
    output: {
        /** Leewou's error envelope is `{error: {type, code, message, param,
         *  details, request_id}}`; a failed job is synthesized into the same
         *  shape by the job lifecycle. The machine `code` is what an agent
         *  branches on (`creator_not_found`, `data_collecting`,
         *  `insufficient_credits`, `rate_limited`). */
        fromError: ({ data, utils }) => {
            const message = utils.json.optionalGet(
                data.output,
                "$.error.message",
            );
            const code = utils.json.optionalGet(data.output, "$.error.code");
            return {
                message: typeof message === "string" && message !== ""
                    ? message
                    : "Leewou API error",
                ...(typeof code === "string" ? { code } : {}),
                raw: data.output,
            };
        },
    },
});
