import { z } from "zod";

/** Shared fragments for the MiroMiro endpoint schemas — the vendor mirror
 *  (https://miromiro.app/api/docs, 2026-12-11). Only what two or more
 *  endpoints use lives here. Every endpoint is a GET whose input is scalar
 *  query params. */

/** The page to read: MiroMiro needs a public http(s) page. */
export const zPageUrl = z.string().regex(/^https?:\/\/\S+$/).describe(
    "The public page to read, including the http:// or https:// scheme, " +
        "e.g. 'https://stripe.com'. Pages behind a login cannot be read.",
);

export const zRender = z.boolean().describe(
    "Load the page in a real browser and run its JavaScript before " +
        "extracting. Adds 5 credits. Rarely needed: when a plain read comes " +
        "back as a JavaScript app shell or the site refuses it, MiroMiro " +
        "re-runs the call in a browser by itself at no extra charge. Use it " +
        "for media that only loads on scroll, or with screenshot. Default " +
        "false.",
);

export const zFresh = z.boolean().describe(
    "Skip the 24-hour cache and re-extract from the live page, charged " +
        "normally. Default false: an identical call within 24 hours is " +
        "served from cache at 0 credits.",
);

export const zScreenshot = z.union([z.boolean(), z.literal("full")]).describe(
    "Requires render=true. true captures the 1440x900 viewport, 'full' " +
        "the whole page height; the response gains a screenshot URL that " +
        "stays live for 7 days. No credits beyond the render surcharge.",
);

/** A comma-separated field selection: trims the response, never the
 *  price. Each endpoint states its own field names. */
export const fieldsOf = (names: string) =>
    z.string().regex(/^[A-Za-z]+(,[A-Za-z]+)*$/).describe(
        "Comma-separated list of fields to return (" + names + "). Omit " +
            "for the full object. Trims the response only; the credit cost " +
            "is unchanged.",
    );

export const zFramework = z.enum([
    "tailwind",
    "html",
    "jsx",
    "vue",
    "elementor",
    "shopify",
]).describe(
    "The code you get back. tailwind: markup with utility classes " +
        "(default). html: markup plus a companion stylesheet. jsx: a React " +
        "component. vue: a single-file component. elementor: an importable " +
        "Elementor template (save code as .json, import under Templates > " +
        "Saved Templates). shopify: a theme section (save code as " +
        "sections/<name>.liquid).",
);

export const zTheme = z.enum(["light", "dark"]).describe(
    "Which colour scheme to extract. Default light. dark returns the " +
        "site as people see it in dark mode, where the site has one; the " +
        "response's theme field says which one came back.",
);
