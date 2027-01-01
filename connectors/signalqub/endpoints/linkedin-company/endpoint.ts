import { defineEndpoint } from "@shared/core";
import { query } from "./schema/inputs.ts";
export default defineEndpoint({
    meta: {
        displayName: "Get a LinkedIn company profile",
        summary:
            "Read a company overview and specialties by LinkedIn company handle.",
        description:
            "Resolve a LinkedIn company slug to its public overview, website, industry, size and specialties.",
        categories: ["linkedin"],
    },
    endpoint: "/linkedin/company",
    request: { method: "GET", path: "/linkedin/company" },
    input: { schema: { queryParams: query } },
});
