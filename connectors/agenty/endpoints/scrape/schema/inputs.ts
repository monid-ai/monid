import { z } from "zod";
import { navigationFields, zPageUrl } from "../../../schema/common.ts";

/** One named field read from the page by CSS selector. */
const zScrapeField = z.object({
    name: z.string().min(1).max(64).describe(
        "Key for this field in the result object.",
    ),
    selector: z.string().min(1).describe(
        "CSS selector of the element(s) to read, e.g. '.product-card " +
            ".price'.",
    ),
    extract: z.enum(["TEXT", "HTML", "ATTR"]).describe(
        "What to read from each match: its whitespace-collapsed TEXT " +
            "(default), its inner HTML, or an ATTR (see attribute).",
    ).optional(),
    attribute: z.string().min(1).describe(
        "Attribute to read when extract is ATTR. Default href; href and " +
            "src values are made absolute.",
    ).optional(),
    multiple: z.boolean().describe(
        "Return every match as an array instead of the first match only. " +
            "Default false.",
    ).optional(),
}).strict();

/** POST /scrape body — the vendor mirror (api.agenty.ai/openapi.json,
 *  2026-12-16). Omitted: raw `html` instead of `url` (this connector
 *  fetches pages) and `selectors`, the vendor's `{name: selector}`
 *  shorthand for TEXT fields, which `fields` already expresses. */
export const zScrapeBody = z.object({
    url: zPageUrl,
    fields: z.array(zScrapeField).min(1).max(32).describe(
        "The fields to read from the page, 1 to 32.",
    ).optional(),
    render: z.boolean().describe(
        "Render JavaScript in a real browser (default true, 5 credits). " +
            "Set false for a plain HTTP fetch of the static HTML (1 " +
            "credit) when the fields are in the server's response.",
    ).optional(),
    waitFor: navigationFields.waitFor.optional(),
    goToOptions: navigationFields.goToOptions.optional(),
    userAgent: navigationFields.userAgent.optional(),
    viewport: navigationFields.viewport.optional(),
    proxy: navigationFields.proxy.optional(),
}).strict();
