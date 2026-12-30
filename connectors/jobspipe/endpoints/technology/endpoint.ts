import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zJobsPipeTechnologyPath } from "./schema/inputs.ts";

/** `GET /v1/technologies/{slug}` — one technology's adoption. 3 credits
 *  per call; an unknown slug is a 404. */
export default defineEndpoint({
    meta: {
        displayName: "Get Technology Adoption",
        summary:
            "Show one technology's adoption: companies using it, monthly " +
            "trend, top countries.",
        description:
            "Read one technology's adoption from job postings. Returns " +
            "its company and job counts, monthly adoption, recent " +
            "adopters, top companies by tier, top countries and top " +
            "occupations, and the first and last date it was seen. " +
            "Supports any slug the technology list or resolver returns. " +
            "Suited for sizing a technology's market, finding its users " +
            "and tracking its growth. To turn a product name into its " +
            "slug for free, use jobspipe#technologies/resolve.",
        docsUrl: "https://docs.jobspipe.dev/api-reference/technologies",
        categories: ["company-enrichment"],
        notes: [
            "3 credits per call. An unknown slug (404) costs nothing.",
        ],
    },
    request: { method: "GET", path: "/technologies/{slug}" },
    input: {
        schema: { pathParams: zJobsPipeTechnologyPath },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 3 },
            label: "call",
            description: "3 credits per call",
        },
        /** One call. */
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** JobsPipe sends no receipt here: every answer. Should one come, the
         *  receipt ÷ 3 credits is the units. */
        evidence: ({ data, utils }) => {
            const body = data.output;
            if (
                body === null || typeof body !== "object" ||
                Array.isArray(body)
            ) {
                return { counts: { RESULT: 0 } };
            }
            const receipt = [
                utils.json.optionalGet(body, "$.metadata.credits_charged"),
                utils.json.optionalGet(body, "$.credits_charged"),
                utils.json.optionalGet(
                    data.lifecycle?.state ?? null,
                    "$.data.creditsCharged",
                ),
            ].find((v) =>
                typeof v === "number" && Number.isInteger(v) && v >= 0
            );
            if (typeof receipt === "number") {
                return { counts: { RESULT: receipt / 3 } };
            }
            return { counts: { RESULT: 1 } };
        },
    },
});
