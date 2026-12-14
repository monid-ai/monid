import { z } from "zod";

/**
 * pinterest/pins/search 2.4.1: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/pinterest/pins/search),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zPinterestPinsSearchOptions = z.strictObject({
    "query": z.string().min(1).max(200).describe(
        'The words to search, as typed in Pinterest\'s search box, in any language. Pinterest corrects words it reads as a typo and searches the correction. Examples: "scandinavian living room", "salon scandinave".',
    ),
    "less_ai": z.boolean().describe(
        "Pinterest's Less AI filter: fewer images made or changed by AI, for photos of real things (an article's illustrations). Pinterest applies it only to the searches it offers it on: not to one it treats as sensitive (words about tobacco) nor to some others (cognac, 01/12), where it answers the same pins. `less_ai_applied` says whether it was applied. Default: false. Example: true.",
    ).optional(),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,12000}$"))
        .describe(
            "Where to go on, from `next` in an answer, as it is: opaque, and only for the search it was given with (otherwise `invalid_cursor`).",
        ).optional(),
});
