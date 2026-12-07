import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zStoryPathParams, zStoryQueryParams } from "./schema/inputs.ts";

/** GET /news-api/stories/{story_id} — every article of one story. */
export default defineEndpoint({
    meta: {
        displayName: "NewsCatcher Story Coverage",
        summary: "Get every article of one news story, best sources first.",
        description: "All the coverage of one news event: every distinct " +
            "article of a story (the articles that report the same event), " +
            "best sources first, with the number of newsrooms (distinct " +
            "publishers) that cover it and the publication times of the " +
            "earliest and latest article. Each article carries its " +
            "headline, URL, publisher domain, language, publication time " +
            "and content type. Take the story id from the `story.id` of a " +
            "newscatcher#news-api/search result. Suited to checking how " +
            "widely something was reported, who broke it, and how coverage " +
            "spread across languages.",
        docsUrl:
            "https://www.newscatcherapi.com/docs/api-reference/search/get-a-story-and-its-articles",
        categories: ["news-search"],
        notes: [
            "Costs 1 credit per successful request, whatever `limit` is. " +
            "An unknown story id answers 404 and is not charged.",
            "`story_id` goes in pathParams, e.g. " +
            '{"pathParams": {"story_id": "<uuid>"}, "queryParams": ' +
            '{"limit": 100}}.',
        ],
    },
    request: { method: "GET", path: "/news-api/stories/{story_id}" },
    input: {
        schema: {
            pathParams: zStoryPathParams,
            queryParams: zStoryQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
            label: "story",
            description: "1 credit per successful request",
        },
    },
});
