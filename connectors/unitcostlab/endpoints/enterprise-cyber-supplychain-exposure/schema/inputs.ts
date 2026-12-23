import { z } from "zod";

export const body = z.strictObject({
    "domain": z.string().regex(new RegExp("^[a-z0-9.-]+\\.[a-z]{2,}$", "u"))
        .describe(
            'Target enterprise external web domain to scan for tech stack, TLS/SSL posture and DNS security records (e.g. "okta.com", "cloudflare.com").',
        ),
    "npm_packages": z.array(z.string().min(1).max(80)).max(3).describe(
        'Optional list of up to 3 public npm dependencies (e.g. ["lodash", "next"]) to cross-check live OSV.dev advisories.',
    ).optional(),
});
