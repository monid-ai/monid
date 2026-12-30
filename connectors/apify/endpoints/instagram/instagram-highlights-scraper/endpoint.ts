import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zInstagramHighlightsScraperBody } from "./schema/inputs.ts";

/**
 * khadinakbar/instagram-highlights-scraper — List Instagram Highlights.
 *
 * PURE DATA: the async machinery (lifecycle + fromError + the generic
 * usage.evidence) is inherited leaf-wise from the apify provider; the
 * actorId is baked into the start path (owner/name → owner~name, the
 * Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "List Instagram Highlights",
        summary: "Scrape the saved highlight stories of public Instagram " +
            "profiles, with optional live 24-hour stories.",
        description:
            "Reads the highlights of public Instagram profiles (by username, " +
            "profile URL or highlight ID) and returns each story item with " +
            "its photo or video link, posting time, video length, link " +
            "stickers and highlight name. Can list highlights only (title, " +
            "cover, owner) or add live 24-hour stories. One row per story " +
            "item, or per highlight when includeStories is off.",
        docsUrl: "https://apify.com/khadinakbar/instagram-highlights-scraper",
        categories: ["instagram"],
        notes: [
            "includeStories selects the billed row line: on (default) bills " +
            "story_item per story, off bills highlight_found per highlight.",
            "includeActiveStories (off by default) adds live stories as " +
            "story_item rows plus one active_story_lookup per username " +
            "checked.",
            "maxTotalItems caps all saved rows in the run; status rows " +
            "(includeStatusRows) are free and not counted.",
        ],
    },
    endpoint: "/khadinakbar/instagram-highlights-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/khadinakbar~instagram-highlights-scraper/runs",
    },
    input: {
        schema: {
            body: zInstagramHighlightsScraperBody.extend({
                // the limiting knobs, floored and capped at the binding so
                // the estimate is deducible (D25); defaults/caps are the
                // actor's published default/maximum (maxTotalItems: published
                // default 5000 lowered to 100, the ≤100 default rule)
                maxHighlightsPerUser: zInstagramHighlightsScraperBody.shape
                    .maxHighlightsPerUser.unwrap().min(1).max(200)
                    .default(20),
                maxStoriesPerHighlight: zInstagramHighlightsScraperBody.shape
                    .maxStoriesPerHighlight.unwrap().min(1).max(1000)
                    .default(100),
                maxActiveStoriesPerUser: zInstagramHighlightsScraperBody.shape
                    .maxActiveStoriesPerUser.unwrap().min(1).max(200)
                    .default(100),
                maxTotalItems: zInstagramHighlightsScraperBody.shape
                    .maxTotalItems.unwrap().min(1).max(100000)
                    .default(100),
                // mode switches at the actor's published defaults (true);
                // the live-stories add-on is off unless asked
                includeHighlights: zInstagramHighlightsScraperBody.shape
                    .includeHighlights.unwrap().default(true),
                includeStories: zInstagramHighlightsScraperBody.shape
                    .includeStories.unwrap().default(true),
                includeActiveStories: zInstagramHighlightsScraperBody.shape
                    .includeActiveStories.unwrap().default(false),
            }),
        },
    },
    usage: {
        /** The WHOLE published card (design D29): every charge event the
         *  actor publishes is a line, ids normalize from the event names
         *  (D28), amounts are the Business-tier rates. */
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "actor start",
                    // vendor charge event: "apify-actor-start"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-24 GOLD tier
                    consumes: { credit: "default", amount: 0.00005 },
                },
                story_item: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "story items",
                    description:
                        "highlight stories (includeStories on) and live stories",
                    // vendor charge event: "story-item"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-24 GOLD tier
                    consumes: { credit: "default", amount: 0.0018 },
                },
                highlight_found: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "highlights",
                    description: "one row per highlight (includeStories off)",
                    // vendor charge event: "highlight-found"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-24 GOLD tier
                    consumes: { credit: "default", amount: 0.0014 },
                },
                active_story_lookup: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "live stories checks",
                    description:
                        "one per username checked (includeActiveStories on)",
                    // vendor charge event: "active-story-lookup"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-24 GOLD tier
                    consumes: { credit: "default", amount: 0.008 },
                },
            },
        },
        /** Upper bound: highlights read (per username × maxHighlightsPerUser,
         *  plus direct highlight IDs) × maxStoriesPerHighlight when stories
         *  are expanded, then live stories; every saved row shares the
         *  run-total maxTotalItems cap ("the most rows one run may save
         *  across all profiles"). */
        estimate: ({ data }) => {
            const body = data.input.body;
            const users = (body.usernames ?? []).length;
            const highlights = (body.includeHighlights
                ? users * body.maxHighlightsPerUser
                : 0) +
                (body.highlightIds ?? []).length;
            const highlightRows = body.includeStories
                ? highlights * body.maxStoriesPerHighlight
                : highlights;
            const liveRows = body.includeActiveStories
                ? users * body.maxActiveStoriesPerUser
                : 0;
            // live stories bill at least as much as highlights, so they
            // take the shared cap first to keep the estimate an upper bound
            const live = Math.min(liveRows, body.maxTotalItems);
            const saved = Math.min(highlightRows, body.maxTotalItems - live);
            return {
                counts: {
                    story_item: (body.includeStories ? saved : 0) + live,
                    highlight_found: body.includeStories ? 0 : saved,
                    active_story_lookup: body.includeActiveStories ? users : 0,
                },
            };
        },
        /** OVERRIDES the provider evidence (per-line story for this card):
         *  free status rows (recordType "target_status") are dropped; live
         *  stories (recordType "active_story") are story items; the other
         *  rows bill by the includeStories mode. The live-stories check is
         *  billed per username checked (upper bound: every username). */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const body = data.input.body ?? {};
            const billable = rows.filter((row) =>
                utils.json.optionalGet(row, "$.recordType") !== "target_status"
            );
            const live = billable.filter((row) =>
                utils.json.optionalGet(row, "$.recordType") === "active_story"
            ).length;
            const saved = billable.length - live;
            const stories =
                utils.json.optionalGet(body, "$.includeStories") !== false;
            const checks =
                utils.json.optionalGet(body, "$.includeActiveStories") === true
                    ? (utils.json.optionalLen(body, "$.usernames") ?? 0)
                    : 0;
            return {
                counts: {
                    story_item: (stories ? saved : 0) + live,
                    highlight_found: stories ? 0 : saved,
                    active_story_lookup: checks,
                },
            };
        },
    },
});
