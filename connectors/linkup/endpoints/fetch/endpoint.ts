import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zLinkupFetchBody } from "./schema/inputs.ts";

/**
 * Linkup /fetch — one URL to clean markdown.
 *
 * SELECTED-PRICE billing, like /search: Linkup publishes one flat price per
 * call for each `mode` × `renderJs` cell, plus a flat surcharge when a
 * `schema` asks for structured output. One line per cell (exactly one
 * counted, from the request) and a `structured_output` line counted when
 * `schema` is present (design D19, the kling pattern).
 */
export default defineEndpoint({
    meta: {
        displayName: "Fetch",
        summary: "Read one web page or PDF as clean markdown, with optional " +
            "JSON extraction.",
        description: "Turns a public URL into markdown ready for a model. " +
            "Supports JavaScript rendering for client-side-rendered pages, a " +
            "pro mode for pages that are hard to retrieve, the page's raw " +
            "source, its image list, and structured extraction: pass a JSON " +
            "Schema, with optional instructions, and the matching data comes " +
            "back next to the markdown. Reads only the URL given; it does " +
            "not follow links or log in. Suited for reading a search result " +
            "in full, pulling prices or specs from a page and feeding " +
            "documents to retrieval. To find pages to read, use " +
            "linkup#search.",
        docsUrl:
            "https://docs.linkup.so/pages/documentation/endpoints/fetch/reference",
        categories: ["web-extraction"],
        notes: [
            "$0.001 per page; $0.005 with renderJs or mode 'pro', $0.01 with " +
            "both. A schema adds $0.001. A page that returns 404 or cannot " +
            "be reached is free. A page that comes back nearly empty (built " +
            "by JavaScript, or blocking bots) is still charged.",
            "If the markdown is nearly empty, retry with renderJs true.",
        ],
    },
    request: { method: "POST", path: "/fetch" },
    input: {
        schema: {
            // Linkup's documented defaults, applied at the binding (D25): the
            // two price selectors the estimate reads.
            body: zLinkupFetchBody.extend({
                mode: zLinkupFetchBody.shape.mode.unwrap().default("standard"),
                renderJs: zLinkupFetchBody.shape.renderJs.unwrap()
                    .default(false),
            }),
        },
    },
    usage: {
        /** Linkup's published card, captured 2026-12-23
         *  (https://docs.linkup.so/pages/documentation/platform/pricing). */
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                standard: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.PAGE,
                    // $0.001 — standard mode, no JS rendering
                    consumes: { credit: "default", amount: 0.001 },
                    label: "fetch",
                    description: "standard mode, no JavaScript rendering",
                },
                standard_render_js: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.PAGE,
                    // $0.005 — standard mode, renderJs
                    consumes: { credit: "default", amount: 0.005 },
                    label: "fetch + JS rendering",
                    description: "standard mode with JavaScript rendering",
                },
                pro: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.PAGE,
                    // $0.005 — pro mode, no JS rendering
                    consumes: { credit: "default", amount: 0.005 },
                    label: "pro fetch",
                    description: "pro mode, no JavaScript rendering",
                },
                pro_render_js: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.PAGE,
                    // $0.01 — pro mode, renderJs
                    consumes: { credit: "default", amount: 0.01 },
                    label: "pro fetch + JS rendering",
                    description: "pro mode with JavaScript rendering",
                },
                structured_output: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.PAGE,
                    // +$0.001 — any combination with a `schema`
                    consumes: { credit: "default", amount: 0.001 },
                    label: "structured output",
                    description: "typed JSON extraction via `schema`",
                },
            },
        },
        /** One call, priced by the request's `mode` × `renderJs`, plus the
         *  structured-output surcharge when `schema` is set (null reads as
         *  absent). The estimate sees the caller's body, where `renderJs` may
         *  still be a string: Linkup renders on "true" in any letter case. */
        estimate: ({ data }) => {
            const pro = data.input.body.mode === "pro";
            const flag = data.input.body.renderJs;
            const js = flag === true ||
                (typeof flag === "string" && flag.toLowerCase() === "true");
            const key = pro
                ? (js ? "pro_render_js" : "pro")
                : (js ? "standard_render_js" : "standard");
            return {
                counts: {
                    [key]: 1,
                    ...((data.input.body.schema ?? null) !== null
                        ? { "structured_output": 1 }
                        : {}),
                },
            };
        },
        /** A 2xx is one billed page, a nearly empty one included: Linkup
         *  charges it (measured 2026-12-24). Linkup charges nothing on an
         *  error (a page that is a 404 is a 400), and error envelopes never
         *  reach this fn. Keyed from the request. */
        evidence: ({ data }) => {
            const pro = data.input.body.mode === "pro";
            const flag = data.input.body.renderJs;
            const js = flag === true ||
                (typeof flag === "string" && flag.toLowerCase() === "true");
            const key = pro
                ? (js ? "pro_render_js" : "pro")
                : (js ? "standard_render_js" : "standard");
            return {
                counts: {
                    [key]: 1,
                    ...((data.input.body.schema ?? null) !== null
                        ? { "structured_output": 1 }
                        : {}),
                },
            };
        },
    },
});
