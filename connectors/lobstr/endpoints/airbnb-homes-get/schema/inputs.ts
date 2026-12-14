import { z } from "zod";

/**
 * airbnb/homes/get 1.2.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/airbnb/homes/get),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zAirbnbHomesGetOptions = z.strictObject({
    "home": z.string().min(1).max(2000).describe(
        "The home: its id on Airbnb (a search's `id`), or its page's address as the browser shows it (https://www.airbnb.com/rooms/<id>?...), from any of Airbnb's sites (fr.airbnb.com, airbnb.co.uk...). The dates and guests in the address (check_in, check_out, adults...) are the stay priced, unless `checkin`, `checkout` and the guests below say another. A search's address is refused with what to do (`invalid_home`). Examples: \"1013402113840724461\", \"https://www.airbnb.com/rooms/1013402113840724461?check_in=2026-12-14&check_out=2026-12-17&adults=2\".",
    ),
    "checkin": z.string().describe(
        'The first night of the stay to price, YYYY-MM-DD, with `checkout`. None by default (no price). Example: "2026-12-14".',
    ).optional(),
    "checkout": z.string().describe(
        'The day the stay ends, YYYY-MM-DD, after `checkin`. Example: "2026-12-17".',
    ).optional(),
    "adults": z.number().int().min(1).max(16).describe(
        "The adults of the stay. Default: 1.",
    ).optional(),
    "children": z.number().int().min(0).max(16).describe(
        "The children of the stay, from 2 to the age the home says (`guests.children_max_age`, 12 or 17). Default: 0.",
    ).optional(),
    "infants": z.number().int().min(0).max(5).describe(
        "The infants of the stay (under 2). Default: 0.",
    ).optional(),
    "pets": z.number().int().min(0).max(5).describe(
        "The pets of the stay. Default: 0.",
    ).optional(),
    "currency": z.string().regex(new RegExp("^[A-Za-z]{3}$")).describe(
        'The currency of the prices, ISO 4217 (USD, EUR, GBP...), as Airbnb converts them. Default: "USD". Example: "USD".',
    ).optional(),
    "locale": z.string().regex(new RegExp("^[a-z]{2}(-[A-Z]{2})?$")).describe(
        'The language of the page: Airbnb\'s own words, and the host\'s texts as Airbnb translates them (`name`, `description`; their `_original` keeps the host\'s own words). Default: "en". Example: "en".',
    ).optional(),
});
