import { defineEndpoint } from "@shared/core";
import { zGoogleNewsQueryParams } from "./schema/inputs.ts";

/** GET /google/news — Google News Search. */
export default defineEndpoint({
    meta: {
        displayName: "Google News Search",
        summary:
            "Search Google News for articles on a topic and get headline, source, date, link and thumbnail.",
        description:
            "Search Google News and get the matching articles as JSON: position, title, link, snippet, source, publication date (ISO and relative), thumbnail, story_token for the full coverage of a story, and the related publications and topic menu links Google shows. Localize with country (gl) and language (hl), sort by date with so=1, and paginate with start or page. Suited to news monitoring, brand and competitor alerts and grounding an agent in what was published today.",
        docsUrl: "https://scrappa.co/docs/google-news-api/google_news",
        categories: ["news-search"],
        notes: [
            "Pass `q`, or a `topic_token`, `publication_token`, `section_token`, `story_token` or `kgmid` copied from an earlier output, to browse by topic, publisher, section or story.",
            "Do not combine `q` with `topic_token`, `publication_token`, `section_token`, `story_token` or `kgmid`. Send `kgmid` alone, without the other tokens. Do not combine `start` with `page`. The vendor refuses these combinations with a 4xx.",
            "`so=1` sorts by date; the default is Google's relevance ranking.",
        ],
    },
    request: { method: "GET", path: "/google/news" },
    input: {
        schema: {
            queryParams: zGoogleNewsQueryParams,
        },
    },
});
