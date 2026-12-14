import { z } from "zod";

/**
 * pinterest/pins/get 1.0.2: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/pinterest/pins/get),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zPinterestPinsGetOptions = z.strictObject({
    "pin": z.string().min(1).max(500).describe(
        'The pin: its number (1109855901966859324), an ad\'s id (AQ..., from lobstr#pinterest/pins/search with an account), or its address as the browser shows it, on any of Pinterest\'s domains (pinterest.com/pin/1109855901966859324/, pinterest.fr/pin/...). A pin.it short link is not taken: open it and copy the page\'s address. The id a search signed out gives (e1_...) opens no pin (`invalid_pin`). Examples: "1109855901966859324", "https://www.pinterest.com/pin/1109855901966859324/".',
    ),
});
