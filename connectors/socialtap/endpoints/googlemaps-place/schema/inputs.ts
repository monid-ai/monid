import { z } from "zod";
import { zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/googlemaps/place` query parameters. */
export const zGoogleMapsPlaceQueryParams = z.object({
    url: z.string().max(2048).describe(
        "A Google Maps place link (google.com/maps/place/…, " +
            "maps.app.goo.gl/… share links, maps.google.com/?cid=…, " +
            "g.page/…), or the place's ID: a place ID (ChIJ…), feature ID " +
            "(0x…:0x…) or CID.",
    ),
    lang: z.string().describe(
        "Preferred language: a BCP-47 tag such as en or pt-BR " +
            "(case-insensitive; _ is read as -). The language of the place's " +
            "categories, hours, description and attributes: a BCP-47 tag " +
            "such as en, de or pt-BR (Google's hl). Default: en.",
    ).optional(),
    country: z.string().describe(
        "Region: an ISO 3166-1 alpha-2 country code such as US or BR " +
            "(case-insensitive). The country Google answers for (its gl): an " +
            "ISO 3166-1 alpha-2 code such as US or DE. Default: US.",
    ).optional(),
    ...zCommonShape,
}).strict();
