import { z } from "zod";

/**
 * lacentrale/listings/search 2.2.4: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/lacentrale/listings/search),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zLacentraleListingsSearchOptions = z.strictObject({
    "url": z.string().regex(
        new RegExp("^https://(www\\.)?lacentrale\\.fr/listing/?(\\?.*)?$"),
    ).describe(
        'A https://www.lacentrale.fr/listing search URL. Defaults: page 1, cars and utility vehicles (vertical=carTruck), the site’s relevance order, no other filters. Use makesModelsCommercialNames=RENAULT:CLIO (semicolon-separated choices), energies=dies,ess,elec,hyb,plug_hyb,not_plug_hyb,gpl,eth,alt; priceMin/Max in euros, yearMin/Max in calendar years and mileageMin/Max in kilometres. Sort with sortBy=firstOnlineDateDesc (newest), priceAsc/Desc, mileageAsc/Desc, firstTrafficDateAsc/Desc or proximityAsc/Desc. Supports the site’s other typed /listing filters; unknown parameters are refused. Page is one-based and limited to 347: at most 7,981 results. Narrow filters to retrieve more. Ranking uses the French proxy’s location unless continuing with next; it may differ from a personal browser with another location or seed. Examples: "https://www.lacentrale.fr/listing?energies=dies&sortBy=firstOnlineDateDesc", "https://www.lacentrale.fr/listing?makesModelsCommercialNames=RENAULT:CLIO&energies=ess&priceMax=20000".',
    ),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,8000}$"))
        .describe(
            "Where to go on, from next in an answer, as it is: opaque, and only for the search it was given with (otherwise invalid_cursor). It keeps the ranking of the first page (its seed and location) across pages. Leave it out to start at the URL's page.",
        ).optional(),
});
