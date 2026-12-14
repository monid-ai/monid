import { z } from "zod";

/**
 * youtube/videos/search 1.0.1: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/youtube/videos/search),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zYoutubeVideosSearchOptions = z.strictObject({
    "query": z.string().min(1).max(500).describe(
        'Words to search for, as typed in YouTube\'s search box. Example: "n8n tutorial".',
    ),
    "type": z.enum(["all", "videos", "shorts"]).describe(
        'What the search finds: all, the search\'s own mix of videos and shorts (the shorts among the results say `is_short`); videos, videos only; shorts, shorts only. Channels are searched with lobstr#youtube/channels/search. Default: "all".',
    ).optional(),
    "upload_date": z.enum([
        "any",
        "today",
        "this_week",
        "this_month",
        "this_year",
    ]).describe(
        'How recently the videos were uploaded, as the panel\'s "Upload date" filter. Default: "any".',
    ).optional(),
    "duration": z.enum([
        "any",
        "under_3_minutes",
        "3_to_20_minutes",
        "over_20_minutes",
    ]).describe(
        'The videos\' length, as the panel\'s "Duration" filter. Default: "any".',
    ).optional(),
    "features": z.array(
        z.enum([
            "live",
            "4k",
            "hd",
            "subtitles",
            "creative_commons",
            "360",
            "vr180",
            "3d",
            "hdr",
            "location",
            "purchased",
        ]),
    ).max(11).describe(
        'What the videos must have, all of them, as the panel\'s "Features": live (live now), 4k, hd, subtitles (subtitles or closed captions), creative_commons (under a Creative Commons licence), 360 (360°), vr180, 3d, hdr, location (with a place), purchased (bought by the visitor: signed out, none). Example: ["subtitles","4k"].',
    ).optional(),
    "sort": z.enum(["relevance", "popularity"]).describe(
        "The order of the videos: relevance, YouTube's own search order; popularity, YouTube's ranking of the most popular, not views alone. The panel's old order by upload date is gone, and the API answers it in relevance's order (03/12): for the latest videos, filter by `upload_date`. Default: \"relevance\".",
    ).optional(),
    "language": z.string().regex(new RegExp("^[a-z]{2,3}(-[A-Za-z0-9]{2,4})?$"))
        .describe(
            'The language YouTube speaks to the visitor (en, fr, de, es, pt-BR, ja...): the texts of the records, dates, counts and badges, are written in it ("11 months ago", "il y a 11 mois"); the counts are read in it. Default: "en".',
        ).optional(),
    "country": z.string().regex(new RegExp("^[A-Za-z]{2}$")).describe(
        'The visitor\'s country, two letters (US, GB, FR, IN...), whose people YouTube searches for. Default: "US".',
    ).optional(),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,12000}$"))
        .describe(
            "Where to go on, from `next` in an answer, as it is: opaque, and only for the search it was given with (otherwise `invalid_cursor`).",
        ).optional(),
});
