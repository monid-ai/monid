import { defineProvider } from "@shared/core";
import { z } from "zod";
export default defineProvider({
    name: "ukiyo",
    meta: {
        displayName: "Ukiyo",
        summary: "Rent GPUs with Monid payments; no Ukiyo account required.",
        description:
            "Requires the Ukiyo native-payment transport binding. Monid authorizes a binding x402 quote, holds purchase credentials, and reconciles confirmed refunds to the original customer.",
        homepageUrl: "https://u-kiyo.ai",
        docsUrl: "https://pay.u-kiyo.ai/api/openapi.json",
        categories: ["gpu-compute"],
    },
    request: { baseUrl: "https://pay.u-kiyo.ai" },
    auth: {
        credentials: z.object({}),
        inject: ({ data }) => data.request,
    },
    output: {
        fromResponse: ({ data, utils }) =>
            utils.json.omit(data.output, [
                "accessToken",
                "privateKey",
                "password",
                "access",
                "encrypted",
                "recoveryKey",
            ]),
        fromError: ({ data, utils }) =>
            utils.json.omit(data.output, [
                "accessToken",
                "privateKey",
                "password",
                "access",
                "encrypted",
                "recoveryKey",
            ]),
    },
    usage: { model: { kind: "FREE" } },
    timeouts: { requestMs: 30000, runMs: 120000 },
});
