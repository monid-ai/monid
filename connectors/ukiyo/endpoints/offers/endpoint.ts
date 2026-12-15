import { defineEndpoint } from "@shared/core";
export default defineEndpoint({
    meta: {
        displayName: "Discover GPUs",
        summary:
            "Live available GPU offers and hourly prices in USD cents; inventory is not reserved.",
        categories: ["gpu-compute"],
    },
    request: { method: "GET", path: "/api/v1/offers" },
});
