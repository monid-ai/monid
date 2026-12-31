import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { TASK_TIMEOUTS, taskLifecycle } from "../../../schema/lifecycle.ts";
import {
    zMetaAdLimit,
    zMetaAdPageIdArm,
    zMetaAdQueryArm,
} from "./schema/inputs.ts";

const limitBinding = { limit: zMetaAdLimit.default(30) };

export default defineEndpoint({
    meta: {
        displayName: "Meta Ad Library Search",
        summary:
            "Search public Facebook, Instagram, Threads, Messenger and WhatsApp ads by keyword or page ID with creatives, dates, platforms and pagination.",
        description:
            "Search the public Meta Ad Library by keyword, Facebook page ID " +
            "or up to 10 page IDs, filtered by country, active status, media " +
            "type, publisher platform, content language and date range. " +
            "Returns up to 500 ads per call with creative copy, media URLs, " +
            "CTA links, advertiser info, start/end dates and a nextCursor " +
            "for paging. Use queryingai#ads/google-ads-transparency/search " +
            "for Google/YouTube ads instead.",
        docsUrl: "https://docs.querying.ai/engines/ads",
        categories: ["facebook", "seo"],
        notes: [
            "Billing: 0.5 credits per batch of 30 ads returned (minimum 0.5 " +
            "credits per completed search). Holds credits based on limit " +
            "(default 30) and settles on actual ads returned via " +
            "credits.creditsCharged.",
            "Requires query (with optional pageIds) or pageId (with optional " +
            "query); pageId and pageIds are mutually exclusive. Failed tasks " +
            "cost 0 credits.",
        ],
    },
    request: { method: "POST", path: "/ads/meta-ad-library/search" },
    input: {
        schema: {
            body: z.union([
                zMetaAdQueryArm.extend(limitBinding),
                zMetaAdPageIdArm.extend(limitBinding),
            ]),
        },
    },
    timeouts: TASK_TIMEOUTS,
    lifecycle: taskLifecycle,
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            every: 30,
            label: "Meta ads (per 30)",
            description: "0.5 credits per 30 ads returned (minimum 0.5)",
            consumes: { credit: "default", amount: 0.5 },
        },
        estimate: ({ data }) => ({
            // JSON-Schema defaults inside anyOf arms are documented at the
            // binding above but not materialized by AJV.
            counts: { RESULT: data.input.body.limit ?? 30 },
        }),
        evidence: ({ data, utils }) => {
            const returned = utils.json.optionalNum(
                data.output,
                "$.response.returnedCount",
            );
            const ads = utils.json.optionalGet(data.output, "$.response.ads");
            const count = returned !== undefined
                ? returned
                : Array.isArray(ads)
                ? ads.length
                : 1;
            return { counts: { RESULT: Math.max(1, count) } };
        },
    },
});
