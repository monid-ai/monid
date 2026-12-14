import { z } from "zod";

/**
 * AdmiralCapy/brand-kit — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-05 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zBrandKitOutputItem = z.object({
    "inputIndex": z.number().int().describe(
        "The line's position in the input, 1-based.",
    ).optional(),
    "inputUrl": z.string().describe("The line as typed.").optional(),
    "domain": z.string().describe("The host, lower case, without www.")
        .optional(),
    "finalUrl": z.any().describe("Where the home page ended after redirects.")
        .optional(),
    "status": z.enum([
        "kit",
        "noKit",
        "robotsDisallowed",
        "blocked",
        "unreachable",
        "notHtml",
        "duplicate",
        "invalid",
        "skipped",
        "error",
    ]).describe("What happened to this website.").optional(),
    "message": z.string().describe("One plain sentence about the row.")
        .optional(),
    "brandName": z.any().optional(),
    "tagline": z.any().optional(),
    "description": z.any().optional(),
    "logo": z.any().describe(
        "The chosen logo: its URL, source, format, size, digest and the key of the stored file.",
    ).optional(),
    "logoCandidates": z.array(z.object({
        "url": z.string().optional(),
        "source": z.string().optional(),
        "verified": z.boolean().optional(),
    })).optional(),
    "favicon": z.any().describe(
        "The best icon, verified and stored like the logo.",
    ).optional(),
    "icons": z.array(z.object({
        "url": z.string().optional(),
        "rel": z.string().optional(),
        "sizes": z.any().optional(),
        "format": z.any().optional(),
        "stored": z.boolean().optional(),
    })).optional(),
    "appleTouchIcon": z.any().optional(),
    "ogImage": z.any().optional(),
    "themeColor": z.any().optional(),
    "colors": z.object({
        "primary": z.any().optional(),
        "secondary": z.any().optional(),
        "accent": z.any().optional(),
        "background": z.any().optional(),
        "surface": z.any().optional(),
        "text": z.any().optional(),
        "border": z.any().optional(),
    }).describe("The palette by role, each a hex colour or null.").optional(),
    "palette": z.array(z.object({
        "hex": z.string().optional(),
        "rgb": z.record(z.string(), z.any()).optional(),
        "hsl": z.record(z.string(), z.any()).optional(),
        "share": z.number().optional(),
        "roles": z.array(z.string()).optional(),
        "source": z.string().optional(),
    })).optional(),
    "neutrals": z.array(z.object({
        "hex": z.string().optional(),
        "share": z.number().optional(),
    })).optional(),
    "declaredColors": z.array(z.object({
        "hex": z.string().optional(),
        "source": z.string().optional(),
    })).optional(),
    "dark": z.any().optional(),
    "contrast": z.object({
        "textOnBackground": z.number().optional(),
        "whiteOnAccent": z.number().optional(),
        "blackOnAccent": z.number().optional(),
        "meetsAA": z.boolean().optional(),
    }).optional(),
    "fonts": z.object({
        "heading": z.any().optional(),
        "body": z.any().optional(),
        "mono": z.any().optional(),
    }).optional(),
    "radius": z.any().describe(
        "The most frequent border radius on buttons, cards and inputs, with the stylesheet or page it came from.",
    ).optional(),
    "typeScale": z.array(z.object({
        "selector": z.string().optional(),
        "sizePx": z.any().optional(),
        "weight": z.any().optional(),
    })).describe(
        "One entry per body and heading level with a font declaration, size converted to pixels.",
    ).optional(),
    "fontFamilies": z.array(z.object({
        "family": z.string().optional(),
        "roles": z.array(z.string()).optional(),
        "source": z.string().optional(),
        "googleFontsUrl": z.any().optional(),
        "files": z.array(z.record(z.string(), z.any())).optional(),
    })).optional(),
    "tokens": z.object({
        "css": z.string().optional(),
        "tailwind": z.string().optional(),
        "dtcg": z.record(z.string(), z.any()).optional(),
        "shadcn": z.string().optional(),
    }).describe(
        "The theme as CSS custom properties, a Tailwind v4 @theme block, a DTCG design-tokens object and a shadcn/ui variable block.",
    ).optional(),
    "socials": z.object({
        "linkedin": z.any().optional(),
        "x": z.any().optional(),
        "facebook": z.any().optional(),
        "instagram": z.any().optional(),
        "youtube": z.any().optional(),
        "github": z.any().optional(),
        "tiktok": z.any().optional(),
        "threads": z.any().optional(),
        "bluesky": z.any().optional(),
    }).optional(),
    "sources": z.record(z.string(), z.any()).describe(
        "The page or stylesheet each group was read from.",
    ).optional(),
    "pagesRead": z.array(z.string()).optional(),
    "stylesheetsRead": z.array(z.string()).optional(),
    "scrapedAt": z.string().describe("When the site was read, ISO 8601 UTC.")
        .optional(),
    "change": z.any().describe(
        "The comparison with the saved state when Track changes is on.",
    ).optional(),
    "changedFields": z.array(z.string()).describe(
        "The kit fields that differ from the saved state.",
    ).optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zBrandKitOutput = z.array(
    zBrandKitOutputItem.or(z.record(z.string(), z.unknown())),
);
