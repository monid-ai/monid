import { z } from "zod";

/**
 * google_maps/reviews/list 1.3.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/google_maps/reviews/list),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zGoogleMapsReviewsListOptions = z.strictObject({
    "place": z.string().regex(
        new RegExp(
            "^(ChIJ[A-Za-z0-9_-]{23}|0x[0-9a-f]{1,16}:0x[0-9a-f]{1,16}|[0-9]{1,20}|https://(www\\.)?google\\.[a-z.]{2,6}/maps\\S*|https://maps\\.google\\.[a-z.]{2,6}/\\S*)$",
        ),
    ).describe(
        'The place: its Google place id (ChIJ..., the `id` lobstr#google-maps/places/search and places/get return), its cid (`ids.cid`, the number in a maps?cid= link), its feature id (`ids.feature_id`, 0x...:0x...), or the link of its page on Google Maps as the browser shows it. A short link (maps.app.goo.gl) is not taken: open it and copy the page\'s link. With only a name, get the place with lobstr#google-maps/places/get first (1 credit). Examples: "ChIJ39Y-tdg1fYcRQcZcBb499do", "15777584755905447489".',
    ),
    "sort": z.enum(["newest", "relevant", "highest", "lowest"]).describe(
        'The order Google Maps offers: newest first, most relevant (its own), highest rating first, lowest first. `newest` is the order that reaches every review of a place; Google stops the others after about 1,500. Default: "newest".',
    ).optional(),
    "language": z.string().regex(new RegExp("^[a-z]{2}$")).describe(
        'An ISO 639-1 code (a regional form such as pt-BR is not taken yet). Reviews written in it come first with `sort: relevant`, and aspect labels are written in it. `text` is always as its author wrote it (its `language` says which); a review written in another language also comes with Google\'s `translation` into this one. Default: "en".',
    ).optional(),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,8000}$"))
        .describe(
            "Where to continue, from `next` in an answer, as it is: opaque, and only for the place and sort it was given with (otherwise `invalid_cursor`).",
        ).optional(),
});
