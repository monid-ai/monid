import { defineProvider, presets, Unit, UsageModelKind } from "@shared/core";

export default defineProvider({
    name: "signalqub",
    meta: {
        displayName: "SignalQub",
        summary:
            "Public profiles, posts and videos across YouTube, Instagram, Facebook and LinkedIn.",
        description:
            "Look up social accounts by handle, read channel statistics and browse public uploads, short videos, community updates and company posts. Lists return one page per request.",
        homepageUrl: "https://signalqub.com",
        docsUrl: "https://signalqub.com/docs",
        categories: ["youtube", "instagram", "facebook", "linkedin"],
        notes: [
            "A fresh lookup costs one SignalQub credit. Free cache hits report zero credits.",
            "Use the returned pagination token unchanged to request the next page.",
        ],
    },
    auth: { inject: presets.auth.header("x-api-key") },
    request: { baseUrl: "https://api.signalqub.com/v1" },
    timeouts: { requestMs: 60000, runMs: 65000 },
    usage: {
        credits: {
            default: {
                label: "SignalQub credits",
                description:
                    "Starter pack of 5,500 credits for $19 at https://signalqub.com/pricing",
            },
        },
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            label: "credit",
            consumes: { credit: "default", amount: 1 },
        },
        // All 13 fresh GETs cost one credit in the 2027-01-01 live recordings
        // and https://signalqub.com/openapi.json. Settle the exact receipt.
        estimate: () => ({ counts: { CREDIT: 1 } }),
        evidence: ({ data, utils }) => ({
            counts: {
                CREDIT:
                    utils.json.optionalNum(data.output, "$.credits_charged") ??
                        1,
            },
        }),
        consolidate: ({ data, utils }) => {
            const receipt = utils.json.optionalNum(
                data.output,
                "$.credits_charged",
            );
            const charge = utils.json.pluck(data.output, "$.credits_charged");
            const balance = utils.json.pluck(
                charge.rest,
                "$.credits_remaining",
            );
            return {
                credits: {
                    ...(receipt === undefined ? {} : { default: receipt }),
                },
                output: balance.rest,
            };
        },
    },
    output: {
        fromError: ({ data, utils }) => {
            const message = utils.json.optionalGet(data.output, "$.error");
            if (
                typeof message === "string" &&
                /not found|no longer public|does not exist|no public result found|^youtube channel unavailable[.]?$/i
                    .test(message)
            ) {
                return {
                    code: "not_found",
                    message: "The requested public resource was not found.",
                };
            }
            return {
                code: "request_failed",
                message: "SignalQub could not complete the request.",
            };
        },
    },
});
