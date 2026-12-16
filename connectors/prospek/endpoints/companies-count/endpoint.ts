import { defineEndpoint } from "@shared/core";
import { zCountBody } from "./schema/inputs.ts";

/**
 * `POST /companies/count` — how many companies a segment holds under the
 * same rules `#companies/search` applies. FREE (inherits the provider model).
 */
export default defineEndpoint({
    meta: {
        displayName: "Count Brazilian Companies",
        summary: "Count the B2B leads in a Brazilian segment before paying " +
            "for any.",
        description: "Count active Brazilian companies with a company " +
            "e-mail and phone for an activity code (CNAE) and state, " +
            "optionally narrowed to a city, size or opening window. " +
            "Returns `{count, capped}`; `capped` means more than 20,000. " +
            "An upper bound: opt-outs and repeated phones are removed " +
            "only when prospek#companies/search reads a page. Free.",
        categories: ["company-enrichment"],
    },
    request: { method: "POST", path: "/companies/count" },
    input: { schema: { body: zCountBody } },
});
