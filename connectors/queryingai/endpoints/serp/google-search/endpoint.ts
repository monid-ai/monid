import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { TASK_TIMEOUTS, taskLifecycle } from "../../../schema/lifecycle.ts";
import {
    zGoogleSearchPages,
    zGoogleSearchQueryArm,
    zGoogleSearchUrlArm,
} from "./schema/inputs.ts";

const pageBinding = { pages: zGoogleSearchPages.default(1) };

export default defineEndpoint({
    meta: {
        displayName: "Google Search SERP",
        summary:
            "Structured Google Search results (organic, ads, local pack, PAA, knowledge graph, shopping, optional AI Overview) across 1–50 pages.",
        description:
            "Fetch structured Google Search results for a query or Google " +
            "search URL from any country, US state, coordinate or UULE " +
            "location on desktop, mobile (Android/iOS) or tablet. Returns " +
            "organic results, People Also Ask, related searches, ads, local " +
            "pack, knowledge graph, shopping blocks and optional AI Overview. " +
            "On this synchronous route gotoMode defaults to live (immediate " +
            'redirect resolution, 0.4 credits/page); pass gotoMode: "none" ' +
            "for 0.2 credits/page when raw Google /goto links suffice. Use " +
            "queryingai#serp/google/news for News tab or " +
            "queryingai#serp/google/places for Google Maps.",
        docsUrl: "https://docs.querying.ai/engines/google-search",
        categories: ["web-search", "seo", "geo"],
        notes: [
            "Billing: base rate is 0.2 credits per SERP page, +1 credit for " +
            "state/location targeting, +1 credit for include.aiOverview, and " +
            "+0.3 credits for Chrome-rendered page 1 HTML. Synchronous routes " +
            'default to gotoMode: "live" (2x multiplier: 0.4 credits/page); ' +
            'pass gotoMode: "none" for the 1x base rate (0.2 credits/page).',
            "Standalone aiOverview: true returns only the AI Overview for a " +
            "flat 1 credit with no live multiplier, and cannot be combined " +
            "with pages > 1, page > 1, non-desktop device, state, location, " +
            "uule, gotoMode, include.html, include.rawHtml, " +
            "include.rawResponse or include.aiOverview (vendor returns 422).",
            "Cross-field rules (enforced by vendor 422): include.html and " +
            "include.rawHtml are mutually exclusive, cap pages at 10, and " +
            "cannot be combined with include.rawResponse; render: true " +
            "requires include.html: true; include.rawResponse applies to " +
            "page 1 only and cannot be combined with pages > 1, ios/ipad " +
            "devices, or multi-page mobile/tablet runs; include.aiOverview " +
            "cannot be combined with page > 1.",
            "Failed tasks and non-2xx responses cost 0 credits. Exact settled " +
            "credits come from credits.creditsCharged.",
        ],
    },
    request: { method: "POST", path: "/serp/google/search" },
    input: {
        schema: {
            body: z.union([
                zGoogleSearchQueryArm.extend(pageBinding),
                zGoogleSearchUrlArm.extend(pageBinding),
            ]),
        },
    },
    timeouts: TASK_TIMEOUTS,
    lifecycle: taskLifecycle,
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                page: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.PAGE,
                    label: "SERP page unit",
                    description:
                        "0.2 credits/page at gotoMode: none; 2 units (0.4 credits)/page at default gotoMode: live",
                    consumes: { credit: "default", amount: 0.2 },
                },
                standalone_ai_overview: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "standalone AI Overview",
                    description: "aiOverview: true (flat 1 credit)",
                    consumes: { credit: "default", amount: 1 },
                },
                place_targeting: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "place targeting",
                    description:
                        "US state or latitude/longitude targeting (1 credit none, 2 credits live)",
                    consumes: { credit: "default", amount: 1 },
                },
                ai_overview: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "attached AI Overview",
                    description:
                        "include.aiOverview (1 credit none, 2 credits live)",
                    consumes: { credit: "default", amount: 1 },
                },
                render_page: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.PAGE,
                    label: "rendered HTML page",
                    description:
                        "Chrome-rendered page 1 HTML (0.3 credits none, 0.6 credits live)",
                    consumes: { credit: "default", amount: 0.3 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            if (body.aiOverview === true) {
                return { counts: { standalone_ai_overview: 1 } };
            }
            const mult = body.gotoMode === "none" ? 1 : 2;
            const hasPlace = body.state !== undefined ||
                body.location !== undefined;
            const touch = body.device === "mobile" ||
                body.device === "android" || body.device === "ios" ||
                body.device === "tablet" || body.device === "ipad";
            const renders = body.include?.html === true &&
                (body.page === undefined || body.page === 1) &&
                (touch ? body.render !== false : body.render === true);
            // JSON-Schema defaults inside anyOf arms are documented at the
            // binding above but not materialized by AJV.
            const pages = body.pages ?? 1;
            return {
                counts: {
                    page: pages * mult,
                    ...(hasPlace ? { place_targeting: mult } : {}),
                    ...(body.include?.aiOverview === true
                        ? { ai_overview: mult }
                        : {}),
                    ...(renders ? { render_page: mult } : {}),
                },
            };
        },
        evidence: ({ data }) => {
            const body = data.input.body;
            if (body.aiOverview === true) {
                return { counts: { standalone_ai_overview: 1 } };
            }
            const mult = body.gotoMode === "none" ? 1 : 2;
            const hasPlace = body.state !== undefined ||
                body.location !== undefined;
            const touch = body.device === "mobile" ||
                body.device === "android" || body.device === "ios" ||
                body.device === "tablet" || body.device === "ipad";
            const renders = body.include?.html === true &&
                (body.page === undefined || body.page === 1) &&
                (touch ? body.render !== false : body.render === true);
            // JSON-Schema defaults inside anyOf arms are documented at the
            // binding above but not materialized by AJV.
            const pages = body.pages ?? 1;
            return {
                counts: {
                    page: pages * mult,
                    ...(hasPlace ? { place_targeting: mult } : {}),
                    ...(body.include?.aiOverview === true
                        ? { ai_overview: mult }
                        : {}),
                    ...(renders ? { render_page: mult } : {}),
                },
            };
        },
    },
});
