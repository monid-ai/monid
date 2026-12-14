import { z } from "zod";

/**
 * idealista/listings/get 1.0.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/idealista/listings/get),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zIdealistaListingsGetOptions = z.strictObject({
    "listing": z.string().min(4).max(2000).describe(
        'The listing: its page on idealista.com, idealista.it or idealista.pt (https://www.idealista.com/inmueble/113116490/), or its id (113116490), a record\'s id of lobstr#idealista/listings/search, with `country` when it is not of Spain. Examples: "https://www.idealista.com/inmueble/113116490/", "113116490".',
    ),
    "country": z.enum(["es", "it", "pt"]).describe(
        "The listing's country, with an id: es (Spain, when not given), it (Italy) or pt (Portugal). A page names its own.",
    ).optional(),
    "language": z.enum(["en", "es", "ca", "it", "pt", "fr", "de"]).describe(
        'The language of what idealista writes itself (the title, the characteristics, the energy certificate, the labels) and of the description, when idealista has it in that language; descriptions holds every language it has. Default: "en".',
    ).optional(),
});
