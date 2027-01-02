import { z } from "zod";
import {
    fieldsOf,
    zFramework,
    zFresh,
    zPageUrl,
    zRender,
    zScreenshot,
    zTheme,
} from "../../../schema/common.ts";

/** GET /code query params — the vendor mirror
 *  (https://miromiro.app/api/docs/code, 2026-12-11). */
export const zCodeQueryParams = z.object({
    url: zPageUrl,
    framework: zFramework.optional(),
    section: z.enum([
        "hero",
        "header",
        "footer",
        "pricing",
        "features",
        "testimonials",
        "faq",
        "cta",
    ]).describe(
        "A part of the page by name, for callers that cannot see its " +
            "markup. Ignored when selector is given. A page with no such " +
            "section answers 404 listing the sections it does have.",
    ).optional(),
    selector: z.string().min(1).describe(
        "The CSS selector of the section to extract, e.g. '#pricing', best " +
            "taken from a previous response's sections list. Omit both " +
            "selector and section to get the hero, auto-detected.",
    ).optional(),
    name: z.string().min(1).describe(
        "Component name for framework=jsx (the identifier in 'export " +
            "default function ...'). Default ExtractedSection.",
    ).optional(),
    theme: zTheme.optional(),
    inline_svg: z.boolean().describe(
        "Keep inline SVGs over 2 KB inside the code. By default they move " +
            "to hosted .svg files referenced with <img>, so the component " +
            "stays small. Default false.",
    ).optional(),
    fields: fieldsOf(
        "code, css, sections, tokens, theme, assets, selector, section, " +
            "autoDetected, framework, previewUrl, downloadUrl, svgNote, " +
            "pagePreviewUrl",
    ).optional(),
    render: zRender.optional(),
    fresh: zFresh.optional(),
    screenshot: zScreenshot.optional(),
}).strict();
