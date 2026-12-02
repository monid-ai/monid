import { z } from "zod";

/**
 * POST /v1/sanctions-check body — mirrors https://tolca.tonbot.ca/openapi.json;
 * the `name` bound is the vendor's own (`maxLength: 160` in its MCP
 * `sanctions_check` tool schema).
 */
export const zSanctionsCheckBody = z.object({
    name: z.string().min(1).max(160).describe(
        "Company name to screen (legal or trade name). Companies only.",
    ),
    country: z.string().length(2).describe(
        "Optional ISO 3166 alpha-2 country code of the company (US, GB, CA...).",
    ).optional(),
});
