import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { TASK_TIMEOUTS, taskLifecycle } from "../../../schema/lifecycle.ts";
import { zGoogleNewsBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Google News Search",
        summary:
            "Search Google News across 1–10 pages with publisher metadata, headlines, snippets, links and publish timestamps.",
        description:
            "Run a Google News tab search in a chosen country and language " +
            "(hl) and return structured JSON articles (title, link, source, " +
            "snippet, date and thumbnail) across 1–10 pages (~10 articles " +
            "per page). Use queryingai#serp/google/search for standard web " +
            "SERPs instead.",
        docsUrl: "https://docs.querying.ai/engines/google-news",
        categories: ["news-search", "seo"],
        notes: [
            "Billing: 1 credit per Google News page (1–10 pages). Exact " +
            "settled credits come from credits.creditsCharged.",
            "Failed tasks and non-2xx responses cost 0 credits.",
        ],
    },
    request: { method: "POST", path: "/serp/google/news" },
    input: {
        schema: {
            body: zGoogleNewsBody.extend({
                pages: zGoogleNewsBody.shape.pages.unwrap().default(1),
            }),
        },
    },
    timeouts: TASK_TIMEOUTS,
    lifecycle: taskLifecycle,
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.PAGE,
            label: "news page",
            description: "1 credit per Google News page (~10 articles/page)",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => ({
            counts: { PAGE: data.input.body.pages },
        }),
        evidence: ({ data, utils }) => {
            const pageResults = utils.json.optionalGet(
                data.output,
                "$.response.pageResults",
            );
            const count = Array.isArray(pageResults) && pageResults.length > 0
                ? pageResults.length
                : data.input.body.pages;
            return { counts: { PAGE: count } };
        },
    },
});
