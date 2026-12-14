import { z } from "zod";

/**
 * google_maps/places/get 2.0.3: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/google_maps/places/get),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zGoogleMapsPlacesGetOptions = z.strictObject({
    "place": z.string().min(2).max(300).describe(
        'The place, however you know it: its Google place id (ChIJ..., a search\'s `id`), its cid (`ids.cid`), its feature id (`ids.feature_id`, 0x...:0x...), the link of its page on Google Maps as the browser shows it (a short maps.app.goo.gl link is not taken: open it and copy the page\'s link), or its name with its city as you would search it in Google Maps ("Gramercy Tavern, New York"), for the place Google opens. A name Google answers with several places answers `ambiguous_query` with the first ones (free): send the one you mean. Examples: "ChIJ39Y-tdg1fYcRQcZcBb499do", "15777584755905447489".',
    ),
    "language": z.string().regex(new RegExp("^[a-z]{2}$")).describe(
        'The language of names, categories, hours and labels, as an ISO 639-1 code. Default: "en".',
    ).optional(),
    "country": z.string().regex(new RegExp("^[a-z]{2}$")).describe(
        'The country Google answers for, as an ISO 3166-1 alpha-2 code in lower case. Default: "us".',
    ).optional(),
});
