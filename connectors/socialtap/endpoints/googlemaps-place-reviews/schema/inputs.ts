import { z } from "zod";
import { listShape, zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/googlemaps/place_reviews` query parameters. */
export const zGoogleMapsPlaceReviewsQueryParams = z.object({
    url: z.string().max(2048).describe(
        "A Google Maps place link (google.com/maps/place/…, " +
            "maps.app.goo.gl/… share links, maps.google.com/?cid=…, " +
            "g.page/…), or the place's ID: a place ID (ChIJ…), feature ID " +
            "(0x…:0x…) or CID.",
    ),
    sort: z.enum(["relevance", "newest", "rating_desc", "rating_asc"]).describe(
        "Order of the results. relevance: Google's most relevant first " +
            "(its default). newest: newest first. rating_desc: highest " +
            "rating first. rating_asc: lowest rating first. contains and " +
            "topic take relevance only.",
    ).optional(),
    contains: z.string().max(200).describe(
        "Only reviews that mention these words, as Maps' Search reviews " +
            "box finds them; with sort relevance only.",
    ).optional(),
    topic: z.string().max(100).describe(
        "Only reviews about one of the place's review topics: its name as " +
            "the Google Maps Place API returns it in " +
            "platform_specific.googlemaps.review_topics (same lang), or " +
            "Google's topic ID. Sort relevance only; not with contains.",
    ).optional(),
    lang: z.string().describe(
        "Preferred language: a BCP-47 tag such as en or pt-BR " +
            "(case-insensitive; _ is read as -). The language Google " +
            "translates reviews and replies into " +
            "(platform_specific.googlemaps.translated_text; text stays as " +
            "written), a BCP-47 tag such as en or pt-BR. Relevance also " +
            "ranks reviews written in it first. Default: en.",
    ).optional(),
    since: z.string().describe(
        "Only items at or after this time: RFC 3339 (2026-10-01T12:00:00Z) " +
            "or a date (2026-10-01, midnight UTC). A newest-first list stops " +
            "there, so older pages aren't fetched or charged; a list in " +
            "another order filters each page.",
    ).optional(),
    until: z.string().describe(
        "Only items before this time (exclusive): RFC 3339 or a date " +
            "(midnight UTC).",
    ).optional(),
    ...listShape(5),
    ...zCommonShape,
}).strict();
