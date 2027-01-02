import { z } from "zod";

/**
 * booking/hotels/get 1.0.1: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/booking/hotels/get),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zBookingHotelsGetOptions = z.strictObject({
    "hotel": z.string().min(4).max(2000).describe(
        "The hotel: its page's address on Booking.com, as the browser shows it (https://www.booking.com/hotel/us/doubletree-san-diego-del-mar.html), from any of Booking's sites and languages, or its country and page name written short (us/doubletree-san-diego-del-mar), as lobstr#booking/hotels/search gives it in `page`. Example: \"https://www.booking.com/hotel/us/doubletree-san-diego-del-mar.html\".",
    ),
    "check_in": z.string().describe(
        "The first night, YYYY-MM-DD, with `check_out`: the stay's price and offer, and the calendar's month. Without dates, no price for a stay, and the calendar is this month's. Example: \"2026-12-14\".",
    ).optional(),
    "check_out": z.string().describe(
        'The day the guests leave, YYYY-MM-DD, after `check_in`. Example: "2026-12-15".',
    ).optional(),
    "adults": z.number().int().min(1).max(30).describe(
        "The adults, as the page's guests. Default: 2.",
    ).optional(),
    "children": z.array(z.number().int().min(0).max(17)).max(10).describe(
        "The children's ages, one for each child ([4, 9]). Default: [].",
    ).optional(),
    "rooms": z.number().int().min(1).max(30).describe(
        "The rooms, at most one for each adult. Default: 1.",
    ).optional(),
    "currency": z.string().regex(new RegExp("^[A-Za-z]{3}$")).describe(
        'The currency of the prices, by its code (USD, EUR, GBP...). Default: "USD".',
    ).optional(),
    "locale": z.string().regex(new RegExp("^[a-z]{2}(-[a-z]{2,4})?$")).describe(
        'The language of Booking\'s words in the answer (rooms, facilities, places, the FAQ), as Booking.com writes its languages: en-us, en-gb, fr, de, es... Default: "en-us". Example: "en-us".',
    ).optional(),
});
