import { z } from "zod";

/** GET /api/domain-intel query params, mirrored from the live OpenAPI
 *  (https://api.aitrencher.xyz/openapi.json, read 2026-12-23).
 *  Optionality only; vendor defaults are applied at the binding. */
export const zTrencheraiDomainIntelQueryParams = z.strictObject({
    domain: z.string().regex(
        /^(?=.{1,253}$)([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+(?:[a-zA-Z]{2,63}|xn--[a-zA-Z0-9-]{2,59})$/,
    ).describe(
        "Public domain name, without scheme or path. IP addresses and localhost are not accepted. Example: aitrencher.xyz.",
    ),
    checks: z.string().regex(
        /^(dns|ssl|http)(,(dns|ssl|http))*$/,
    ).describe(
        "Comma-separated checks to run, from dns, ssl, http. Defaults to dns,ssl,http.",
    ).optional(),
});
