import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zBrandQueryParams } from "./schema/inputs.ts";

/**
 * `GET /brand`: 5 credits per resolved brand. An unresolved domain answers
 * 200 with every field empty and costs 0: the vendor charges when the
 * record has a name, an asset or a colour, and the evidence mirrors that.
 */
export default defineEndpoint({
    meta: {
        displayName: "Resolve a Brand",
        summary: "Get a company's logos, colours, fonts, socials and " +
            "description from its domain.",
        description: "Resolve a company domain to its brand: name, " +
            "tagline, description, logos (wordmark, symbol, favicon and " +
            "backdrop, each marked for light or dark backgrounds, with image " +
            "URLs and sizes), brand colours with roles, fonts, social " +
            "profiles, and company facts when published (legal name, NAICS " +
            "code, founded year, contact email, phone and address). Built " +
            "for onboarding screens, CRM enrichment and anything that shows " +
            "a customer's brand back to them. 5 credits per brand; a domain " +
            "that does not resolve to a brand costs 0.",
        docsUrl: "https://hydrafetch.com/docs/concepts/brand",
        categories: ["company-enrichment"],
    },
    request: { method: "GET", path: "/brand" },
    input: { schema: { queryParams: zBrandQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "brands",
            description: "domains that resolved to a brand",
            consumes: { credit: "default", amount: 5 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const name = utils.json.optionalGet(data.output, "$.data.name");
            const resolved = (typeof name === "string" && name !== "") ||
                (utils.json.optionalLen(data.output, "$.data.assets") ?? 0) >
                    0 ||
                (utils.json.optionalLen(data.output, "$.data.colors") ?? 0) >
                    0;
            return { counts: { RESULT: resolved ? 1 : 0 } };
        },
    },
});
