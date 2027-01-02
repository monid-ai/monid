import { z } from "zod";

/**
 * google_lens/matches/search 1.1.1: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/google_lens/matches/search),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zGoogleLensMatchesSearchOptions = z.strictObject({
    "image_url": z.string().max(2000).describe(
        'The image\'s public address, which Google downloads (no sign-in, no cookie): a photo on a store, a copy on your own storage. Lens searches the part of the image it finds most salient (a sofa in a living room). Example: "https://encrypted-tbn1.gstatic.com/shopping?q=tbn:ANd9GcRtwvnhth3bbPZp8cYnVYym3L787a2w_WCoc_Law7PKs97RFrKqSXG59okHwit9PfkPE4GVoSAfvvlMujwhuovSeImTivbjaZkz1kfb2UCC".',
    ),
    "type": z.enum(["visual", "exact"]).describe(
        'Lens\'s tab: visual, the pages with a similar image (about 60, the stores among them with a price); exact, the pages with this very image (up to a few hundred, with its size on each). Default: "visual".',
    ).optional(),
    "query": z.string().max(500).describe(
        'Words Lens adds to the image ("velvet", "Togo armchair"): the matches are those of both. Example: "velvet".',
    ).optional(),
    "language": z.string().regex(new RegExp("^[a-z]{2}(-[A-Z]{2})?$")).describe(
        'The language of Google\'s words (titles Google writes, stock, dates), as Google\'s `hl`. Default: "en". Example: "en".',
    ).optional(),
    "country": z.string().regex(new RegExp("^[a-z]{2}$")).describe(
        'The country whose stores and prices Lens lists, as Google\'s `gl` (ISO 3166-1 alpha-2, lower case): with gb, British stores in pounds. Default: "us". Example: "us".',
    ).optional(),
});
