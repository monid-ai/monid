import { defineEndpoint, UsageModelKind } from "@shared/core";

export default defineEndpoint({
    meta: {
        displayName: "List Permit Vocabulary",
        summary:
            "List every normalized code accepted by construction permit filters.",
        description:
            "Return the complete controlled vocabulary of permit kinds, work classes, statuses, party roles, event types, and filter codes accepted by `isotach#v1/permits/search`, `isotach#v1/permits/stats`, and `isotach#v1/permits/parcels`. Free ($0) and takes no parameters.",
        docsUrl: "https://docs.isotach.ai/catalog/permit-fields",
        categories: ["property-data", "government-data"],
    },
    request: { method: "GET", path: "/v1/permits/vocabulary" },
    usage: { model: { kind: UsageModelKind.FREE } },
});
