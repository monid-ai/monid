import { z } from "zod";

/**
 * youtube/channels/search 1.0.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/youtube/channels/search),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zYoutubeChannelsSearchOptions = z.strictObject({
    "query": z.string().min(1).max(500).describe(
        'Words to search for, as typed in YouTube\'s search box (a name, a subject, a brand). Example: "n8n".',
    ),
    "language": z.string().regex(new RegExp("^[a-z]{2,3}(-[A-Za-z0-9]{2,4})?$"))
        .describe(
            'The language YouTube speaks to the visitor (en, fr, de, es, pt-BR, ja...): `subscribers_text` is written in it ("254K subscribers", "1,6 M d’abonnés"), and `subscribers` read in it. Default: "en".',
        ).optional(),
    "country": z.string().regex(new RegExp("^[A-Za-z]{2}$")).describe(
        'The visitor\'s country, two letters (US, GB, FR, IN...), whose people YouTube searches for. Default: "US".',
    ).optional(),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,12000}$"))
        .describe(
            "Where to go on, from `next` in an answer, as it is: opaque, and only for the search it was given with (otherwise `invalid_cursor`).",
        ).optional(),
});
