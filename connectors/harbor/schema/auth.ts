import { z } from "zod";

/** Public discovery — no credential fields (compiler must not fall back to
 *  `{ apiKey }`, which would make `applyAuth` throw MISSING_CREDENTIAL). */
export const zHarborCredentials = z.object({});
