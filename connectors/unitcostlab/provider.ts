import { defineProvider, presets, UsageModelKind } from "@shared/core";

/** One direct UnitCostLab request per call. The landed cost route inherits
 * the default USD rate. Each recipe declares its own success price. */
export default defineProvider({
    name: "unitcostlab",
    meta: {
        displayName: "UnitCostLab",
        summary:
            "Multi-source decision recipes and China/HK to US landed cost.",
        description:
            "Submit a product, company or research question to a dedicated recipe. UnitCostLab checks the available sources on the server and returns structured findings. Inspect coverage and dates before acting. The landed cost endpoint uses a dated tariff schedule and shipment inputs.",
        homepageUrl: "https://api.unitcostlab.com",
        docsUrl: "https://api.unitcostlab.com/openapi/live-data.json",
        categories: ["decision-models", "government-data"],
        notes: [
            "Each successful request has a fixed USD price. Validation, authentication and provider errors consume no credits.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.unitcostlab.com" },
    timeouts: { requestMs: 30_000, runMs: 30_000 },
    usage: {
        credits: { default: { label: "US dollars" } },
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "landed-cost call",
            consumes: { credit: "default", amount: 0.12 },
        },
    },
    output: {
        fromError: ({ data, utils }) => {
            const code = utils.json.optionalGet(data.output, "$.error");
            const message = utils.json.optionalGet(data.output, "$.message");
            const firstIssue = utils.json.optionalGet(
                data.output,
                "$.issues[0].message",
            );
            const text = [message, firstIssue, code].find((v) =>
                typeof v === "string" && v !== ""
            );
            return {
                message: typeof text === "string"
                    ? text
                    : "UnitCostLab API error",
                ...(typeof code === "string" && code !== ""
                    ? { error_code: code }
                    : {}),
                raw: data.output,
            };
        },
    },
});
