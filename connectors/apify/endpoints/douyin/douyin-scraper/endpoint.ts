import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zDouyinScraperBody } from "./schema/inputs.ts";
import { zDouyinScraperOutput } from "./schema/output.ts";

const { keywords, max_results } = zDouyinScraperBody.shape;

export default defineEndpoint({
    meta: {
        displayName: "Search Douyin Posts",
        summary:
            "Search public Douyin (抖音) video and image posts by keyword.",
        description: "Search Douyin (抖音) for public video and image posts. " +
            "The Actor deduplicates posts by awemeId and keeps each keyword hit in searchMatches. " +
            "When available, creatorProfileCounters includes the profile source, observedAt timestamp " +
            "and counters.follower_count as a decimal string. Search-time authorFollowerCount is a separate metric.",
        docsUrl: "https://apify.com/plutonus/douyin-scraper",
        categories: ["video-search", "image-search"],
        notes: [
            "Supply 1–50 distinct keywords and a limit of 1–2000 posts per keyword. Overlapping posts count toward each limit but are billed once.",
            "Results may be partial or empty. Apify budget limits can skip terms or restrict delivery to a prefix. Monid returns only Dataset rows, so a missing term may have been skipped or had no hits.",
            "A trial covers only the first keyword. An exhausted trial can return an empty Dataset and incur the start fee without running a search.",
            "Monid budgets 180 minutes for polling around the Actor’s 150-minute default. Starting each new term in a batch requires more than 22 minutes plus a delivery reserve of up to 30 minutes on Apify.",
            "The Actor limits multi-keyword metadata batches to 256 MiB of compact Dataset JSON. Oversized base rows can fail the batch before the first write. Optional fields, including profile counters, may be omitted to fit.",
            "Monid fetches the whole Dataset in one request. Large results may exceed the 10-minute HTTP deadline or client memory even after the Actor succeeds.",
            "A status request can fail while the Actor continues running. Reconcile the original run before submitting another order.",
            "Profile counts are unverified. A missing snapshot, ABSENT or UNSUPPORTED_VALUE means unavailable. The string '0' is an observed zero.",
        ],
    },
    endpoint: "/plutonus/douyin-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/plutonus~douyin-scraper/runs",
    },
    // One request reads the entire default Dataset. The HTTP deadline
    // also applies to start and poll, independently of the run budget.
    // Poll less often to limit status requests during multi-hour searches.
    timeouts: { runMs: 10_800_000, requestMs: 600_000, pollMs: 10_000 },
    input: {
        schema: {
            body: z.strictObject({
                keywords,
                max_results: max_results.describe(
                    "Maximum results per keyword, including overlaps.",
                ),
            }).required({ max_results: true }),
        },
        toRequest: ({ data, utils }) => ({
            body: {
                ...utils.json.pick(data.input.body!, [
                    "$.keywords",
                    "$.max_results",
                ]),
                enrich_creators: true,
                enrich_creator_mixes: false,
                creator_research: false,
                content_research: false,
                research_report: false,
                download_covers: false,
                download_slideshow_images: false,
            },
        }),
    },
    output: { schema: zDouyinScraperOutput },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                // Metadata defaults to 256 MiB for one keyword and 1024 MiB
                // for multiple keywords. Both incur one start unit (one per GB, minimum one).
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "Actor start",
                    consumes: { credit: "default", amount: 0.00005 },
                },
                default_dataset_item: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "unique posts",
                    consumes: { credit: "default", amount: 0.00399 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            return {
                counts: {
                    default_dataset_item: body.keywords.length *
                        body.max_results,
                },
            };
        },
    },
});
