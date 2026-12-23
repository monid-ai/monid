import { z } from "zod";

/** GET /api/ping query params, mirrored from the live OpenAPI
 *  (https://api.aitrencher.xyz/openapi.json, read 2026-12-23).
 *  Optionality only; vendor defaults are applied at the binding. */
/** No query parameters. The empty strict schema refuses any. */
export const zTrencheraiPingQueryParams = z.strictObject({});
