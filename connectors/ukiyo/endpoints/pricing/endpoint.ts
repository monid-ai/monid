import { defineEndpoint } from "@shared/core";
export default defineEndpoint({
    meta: {
        displayName: "GPU Pricing",
        summary:
            "Live GPU pricing and payment-method metadata; prices are not hardcoded.",
        categories: ["gpu-compute"],
    },
    request: { method: "GET", path: "/api/pricing" },
});
