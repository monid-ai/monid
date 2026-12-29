import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { TASK_TIMEOUTS, taskLifecycle } from "../../../schema/lifecycle.ts";
import { zGoogleAdsTransparencySearchBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Google Ads Transparency Search",
        summary:
            "Search public Google Ads Transparency Center creatives across Search, YouTube, Maps, Shopping and Play by advertiser ID or domain.",
        description:
            "Search public Google Ads Transparency Center ads by domain " +
            "(e.g. nike.com) or by Google advertiser ID(s), with filters for " +
            "country, Google surface (search, youtube, maps, shopping, play), " +
            "media format (text, image, video) and date range. Optionally set " +
            "details: true to expand each ad's landing URL, payer, full copy " +
            "and targeting/reach metadata. Use " +
            "queryingai#ads/meta-ad-library/search for Meta ads instead.",
        docsUrl: "https://docs.querying.ai/engines/ads",
        categories: ["seo"],
        notes: [
            "Billing: 0.5 credits per 30 ads returned (minimum 0.5 credits), " +
            "plus 0.5 credits per 5 ads detailed when details: true (max " +
            "limit 100 with details: true; max limit 500 without).",
            "Requires advertiserId, advertiserIds or domain. startDate and " +
            "endDate must be provided together. Failed tasks cost 0 credits.",
        ],
    },
    request: { method: "POST", path: "/ads/google-ads-transparency/search" },
    input: {
        schema: {
            body: zGoogleAdsTransparencySearchBody.extend({
                limit: zGoogleAdsTransparencySearchBody.shape.limit.unwrap()
                    .default(30),
            }),
        },
    },
    timeouts: TASK_TIMEOUTS,
    lifecycle: taskLifecycle,
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                ad_batch: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    every: 30,
                    label: "Google ads (per 30)",
                    description:
                        "0.5 credits per 30 ads returned (minimum 0.5)",
                    consumes: { credit: "default", amount: 0.5 },
                },
                detailed_ad_batch: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    every: 5,
                    label: "detailed ads (per 5)",
                    description:
                        "0.5 credits per 5 ads expanded when details: true",
                    consumes: { credit: "default", amount: 0.5 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            return {
                counts: {
                    ad_batch: body.limit,
                    ...(body.details === true
                        ? { detailed_ad_batch: body.limit }
                        : {}),
                },
            };
        },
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
            const detailed = utils.json.optionalNum(
                data.output,
                "$.response.detailedCount",
            );
            return {
                counts: {
                    ad_batch: Math.max(1, count),
                    ...(detailed !== undefined && detailed > 0
                        ? { detailed_ad_batch: detailed }
                        : {}),
                },
            };
        },
    },
});
