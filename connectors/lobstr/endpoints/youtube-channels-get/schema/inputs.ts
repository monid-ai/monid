import { z } from "zod";

/**
 * youtube/channels/get 1.0.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/youtube/channels/get),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zYoutubeChannelsGetOptions = z.strictObject({
    "channel": z.string().min(1).max(300).describe(
        'The channel: its id (UC followed by 22 letters, digits, - or _), its handle (@name) or the address of any of its pages (https://www.youtube.com/@name, /channel/UC..., /c/name, /user/name, or a tab\'s address). A handle or an address is first resolved to the channel\'s id, as YouTube\'s app follows a link: no extra credit. Examples: "@MrBeast", "UCX6OQ3DkcsbYNE6H8uQQuVA".',
    ),
});
