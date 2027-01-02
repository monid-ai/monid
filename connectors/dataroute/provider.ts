import { defineProvider, presets } from "@shared/core";

export default defineProvider({
    name: "dataroute",
    meta: {
        displayName: "DataRoute",
        summary: "Regional search suggestions for keyword research.",
        homepageUrl: "https://dataroute.dev",
        docsUrl: "https://dataroute.dev/docs/api-contract",
        categories: ["web-search"],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.dataroute.dev" },
    timeouts: { requestMs: 15_000, runMs: 20_000 },
    output: {
        fromError: ({ data, utils }) => {
            const { rest } = utils.json.pluck(data.output, "$.billing");
            const message = utils.json.optionalGet(rest, "$.error.message");
            const code = utils.json.optionalGet(rest, "$.error.code");
            return {
                message: typeof message === "string"
                    ? message
                    : "DataRoute API error",
                ...(typeof code === "string" ? { code } : {}),
                raw: rest,
            };
        },
    },
    usage: {
        credits: { default: { label: "US dollars" } },
        consolidate: ({ data, utils }) => {
            // The vendor receipt also contains the account's remaining balance.
            const { value, rest } = utils.json.pluck(data.output, "$.billing");
            const micros = value === undefined
                ? undefined
                : utils.json.optionalNum(value, "$.charge_micro_usd");
            return {
                credits: {
                    ...(micros !== undefined
                        ? { default: micros / 1_000_000 }
                        : {}),
                },
                output: rest,
            };
        },
    },
});
