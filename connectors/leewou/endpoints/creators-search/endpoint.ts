import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zSearchBody } from "./schema/inputs.ts";

/** POST /v1/creators/search — Search creators */
export default defineEndpoint({
    meta: {
        displayName: "Leewou Creator Search",
        summary:
            "Find Instagram, TikTok or YouTube creators with filters on the creator, their content and their audience.",
        description:
            "Search one platform's creators with filters on the creator " +
            "(followers, engagement rate, average likes and views, growth, " +
            "location, gender, age, language, bio, account type, verified, " +
            "contact channels), their content (caption keywords, topic " +
            "tags, hashtags, mentions, lookalikes of a creator) and their " +
            "audience (country and city shares, gender, age, language, " +
            "interests, brand affinity, credibility, audience lookalikes). " +
            "Returns one page of creators (15 by default, up to 50) with " +
            "followers, engagement rate, average likes, bio, average views " +
            "(TikTok, YouTube) and account type (Instagram), and how each " +
            "matched the audience and growth filters, plus the total number " +
            "of matches; page " +
            "through up to 10,000 results. Turn names into the ids and tags " +
            "the filters take with leewou#creators/lookup and the " +
            "leewou#dictionaries/* endpoints. Shortlist here, then decide " +
            "with leewou#creators/report.",
        docsUrl:
            "https://api.leewou.com/docs#tag/discovery/POST/v1/creators/search",
        categories: ["influencers", "instagram", "tiktok", "youtube"],
        notes: [
            "1 credit per creator returned; an empty page is free.",
            "For words, use filters.content.keywords: the default sort " +
            "(keyword_relevance) puts the creators who post about them most " +
            "first, so the first pages are the strongest. For bigger " +
            "creators in the niche, raise filters.creator.followers.min and " +
            "keep that sort; sorting by followers ranks every account that " +
            "has mentioned the words, so large general pages lead.",
            "For who a creator is (dentist, runner, UGC creator), " +
            "filters.creator.bio is the most precise filter. Search the " +
            "creator's niche, not the product.",
            "For a country's audience use filters.audience.locations, e.g. " +
            '[{"location": "United Kingdom", "min_share": 0.3}]; ' +
            "filters.creator.locations is where the creator says they are " +
            "based.",
            "Several topic tags blend into one narrower topic. Outside " +
            "English-speaking markets, search topics and words in the local " +
            "language.",
            'On Instagram, filters.creator.account_types ["personal", ' +
            '"creator"] leaves brand pages out.',
            "Search rows always carry null gender, age_group, language, " +
            "location, contacts and livestream, even when you filter on " +
            "them (the filter still applies, so every row matches it). " +
            "Read them with leewou#creators/report, and contacts with " +
            "leewou#creators/contacts. match is null without audience or " +
            "growth filters.",
        ],
    },
    request: { method: "POST", path: "/creators/search" },
    input: {
        schema: { body: zSearchBody },
        /** Leewou leaves out the creators the calling workspace hid in its
         *  app (`exclude_hidden`, on by default). Here that workspace is
         *  the operator's, shared by every caller, so the wire always turns
         *  it off: a creator hidden there must not vanish from everyone's
         *  results. Callers can't set it (the mirror leaves it out). */
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, {
                exclude_hidden: false,
            }),
        }),
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
            label: "creators returned",
            description:
                "1 Leewou credit per creator on the page; an empty page is free",
        },
        /** The page size asked for (Leewou's default 15): the most one
         *  page can return. */
        estimate: ({ data }) => ({
            counts: { CREDIT: data.input.body.page_size ?? 15 },
        }),
    },
});
