import { z } from "zod";

/**
 * AdmiralCapy/web-evidence-capture — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/AdmiralCapy~web-evidence-capture/builds/default →
 * actorDefinition.input) on 2026-12-05 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zWebEvidenceCaptureBody = z.object({
    "urls": z.array(z.string()).describe(
        "The pages to capture, one per line. Each link must start with http or https. Up to 20 links.",
    ).optional(),
    "waitUntil": z.enum(["load", "domcontentloaded", "networkidle"]).describe(
        "The page event to wait for before capturing: load, domcontentloaded or networkidle.",
    ).optional(),
    "delaySec": z.number().int().min(0).max(30).describe(
        "Seconds to wait after the page is ready, for late scripts and images.",
    ).optional(),
    "viewportWidth": z.number().int().min(640).max(2560).describe(
        "Browser width in pixels. The height is 900. Ignored with a tablet or mobile device profile.",
    ).optional(),
    "fullPage": z.boolean().describe(
        "Take the whole page, or only the first screen. A page taller than the cap is cut at the cap.",
    ).optional(),
    "includePdf": z.boolean().describe(
        "A metadata cover page and the page printed to A4.",
    ).optional(),
    "timestamp": z.boolean().describe(
        "A token from a public RFC 3161 timestamp authority. It proves the bundle existed at or before the authority's time, not who made the page.",
    ).optional(),
    "maxScreenshotHeightPx": z.number().int().min(1000).max(16384).describe(
        "A taller page is cut at this height, with a warning.",
    ).optional(),
    "maxSourceMb": z.number().int().min(1).max(50).describe(
        "The original HTML body is kept up to this size. A larger body is left out with a warning.",
    ).optional(),
    "pageTimeoutSec": z.number().int().min(10).max(120).describe(
        "How long to wait for one page to open.",
    ).optional(),
    "hideSelectors": z.array(z.string()).describe(
        "CSS selectors of elements to hide before the screenshot, the PDF and the rendered HTML, such as a cookie banner. At most 20 entries.",
    ).optional(),
    "deviceProfile": z.enum(["desktop", "tablet", "mobile"]).describe(
        "The capture viewport. Desktop uses the width you set; tablet is 820 x 1180 and mobile is 390 x 844 with touch. The PDF stays A4.",
    ).optional(),
});
