import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zPeopleSearchBody } from "./schema/inputs.ts";

/**
 * `POST /people/search` — the Scrapely People database (60M+ X profiles).
 *
 * BILLING: $0.001 per person returned; `count_only: true` returns only the
 * match total and is free. `limit` is the primary limiting knob (vendor
 * default 100), so the binding requires it on every billed search — and
 * only there: a free count is its own union branch that needs no cap
 * (the hunterio email-finder union pattern). The vendor's `charged_usd`
 * is the claim (provider consolidate).
 */
export default defineEndpoint({
    meta: {
        displayName: "Scrapely People Search",
        summary: "Search 60M+ X (Twitter) profiles by bio, name, location " +
            "and follower counts — counts are free.",
        description: "Search the Scrapely People database of 60M+ X " +
            "profiles and get matching rows: handle, display name, bio, " +
            "follower count, location and website. Filter by bio keywords " +
            "(any, all, or excluded), name, location (included or " +
            "excluded), handle text, follower and following ranges, " +
            "website presence, and profile update date; sort by followers, " +
            "following, update date, handle or name. Set `count_only: " +
            "true` first to size an audience for free — it returns only " +
            "`total` — then pull rows with a `limit` (1-1000, required for " +
            "a billed search) and page with `offset` = `next_offset`. Paid " +
            "per person returned. This is a stored database, not a live " +
            "fetch: for posts use scrapely#search/posts, for one " +
            "account's live audience use scrapely#lists, and to turn a " +
            "found handle into a company domain or work email use " +
            "scrapely#enrich/website or scrapely#enrich/email.",
        docsUrl: "https://scrapely.co/documentation",
        categories: ["twitter", "people-enrichment"],
        notes: [
            "`limit` is lowered to what the operator's data balance covers, " +
            "so a billed search can return fewer rows than asked even when " +
            "`total` is larger.",
        ],
    },
    request: { method: "POST", path: "/people/search" },
    input: {
        schema: {
            body: z.union([
                zPeopleSearchBody.extend({
                    count_only: z.literal(true).describe(
                        "Return only the number of matches (`total`). Free.",
                    ),
                }),
                zPeopleSearchBody.required({ limit: true }),
            ]).describe(
                "Either a free count (`count_only: true`) or a billed row " +
                    "search with an explicit `limit`.",
            ),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "people returned",
            description: "profile rows returned; a count_only search " +
                "returns none",
            consumes: { credit: "default", amount: 0.001 },
        },
        /** A count is free; a row search promises at most its `limit`. */
        estimate: ({ data }) => {
            const body = data.input.body;
            if (body.count_only === true) return { counts: { RESULT: 0 } };
            return { counts: { RESULT: body.limit } };
        },
        /** A count_only answer carries no `rows` at all — zero people. */
        evidence: ({ data, utils }) => ({
            counts: {
                RESULT: utils.json.optionalLen(data.output, "$.rows") ?? 0,
            },
        }),
    },
});
