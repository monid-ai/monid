import { z } from "zod";

/** Shared fragments for the Agenty endpoint schemas — the vendor mirror
 *  (api.agenty.ai/openapi.json, 2026-12-16). Only what two or more
 *  endpoints use lives here. */

/** The page to load. Agenty validates it as an http(s) URL; a `pattern`
 *  survives compilation, so the gate holds before the wire. */
export const zPageUrl = z.string().regex(/^https?:\/\/\S+$/).describe(
    "Full URL of the page, including the http:// or https:// scheme.",
);

/** Navigation options every browser-rendered endpoint forwards to the
 *  renderer. The request-signing options of the REST API (cookies, HTTP
 *  auth, extra headers, injected scripts, mocked responses) are left out:
 *  this connector reads public pages only. */
export const navigationFields = {
    waitFor: z.union([z.string(), z.number().min(0)]).describe(
        "Wait before reading the page: a CSS selector to wait for, or a " +
            "number of milliseconds.",
    ),
    goToOptions: z.object({
        timeout: z.number().min(100).max(60000).describe(
            "Navigation timeout in milliseconds, 100 to 60000. Default " +
                "30000.",
        ).optional(),
        waitUntil: z.enum([
            "load",
            "domcontentloaded",
            "networkidle0",
            "networkidle2",
        ]).describe(
            "When navigation counts as done. Default domcontentloaded; " +
                "networkidle2 suits pages that load data after the first " +
                "paint.",
        ).optional(),
        referer: z.string().describe("Referer header for the navigation.")
            .optional(),
    }).strict(),
    userAgent: z.string().min(1).describe(
        "Browser user agent to send instead of the default.",
    ),
    viewport: z.object({
        width: z.number().min(0).describe("Viewport width in pixels.")
            .optional(),
        height: z.number().min(0).describe("Viewport height in pixels.")
            .optional(),
        deviceScaleFactor: z.number().min(0.01).max(100).describe(
            "Device pixel ratio.",
        ).optional(),
        hasTouch: z.boolean().describe("Emulate a touch screen.").optional(),
        isLandscape: z.boolean().describe("Landscape orientation.")
            .optional(),
        isMobile: z.boolean().describe("Emulate a mobile device.")
            .optional(),
    }).strict(),
    proxy: z.union([z.boolean(), z.string().regex(/^[a-zA-Z]{2}$/)])
        .describe(
            "Load the page through a proxy: true for any country, or a " +
                "2-letter country code such as 'us'. No extra credits.",
        ),
};
