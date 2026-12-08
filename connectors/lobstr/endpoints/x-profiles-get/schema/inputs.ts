import { z } from "zod";

/**
 * x/profiles/get 1.2.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/x/profiles/get),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zXProfilesGetOptions = z.strictObject({
    "profile": z.string().min(1).max(200).describe(
        'The profile: its handle, with or without the @ (nasa, @nasa), or its address on x.com (https://x.com/nasa). Not its display name. Examples: "nasa", "@nasa".',
    ),
});
