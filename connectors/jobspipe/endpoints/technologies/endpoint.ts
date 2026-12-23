import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zJobsPipeTechnologiesQuery } from "./schema/inputs.ts";

/** `GET /v1/technologies` — technologies ranked by adoption. 3 credits for
 *  a page that lists technologies; an empty page is free. */
export default defineEndpoint({
    meta: {
        displayName: "List Technologies",
        summary: "Rank technologies by how many companies and job postings " +
            "name them.",
        description:
            "Rank the technologies job postings name by adoption. Returns " +
            "each technology's slug, name, vendor, category, kind, " +
            "company and job counts and recent growth. Supports filters " +
            "by kind, category and posting country, and paging. Suited " +
            "for technology market research, finding the slug to filter " +
            "on, and spotting rising tools. To find the companies using a " +
            "technology, filter jobspipe#companies/search on a returned " +
            "slug.",
        docsUrl: "https://docs.jobspipe.dev/api-reference/technologies",
        categories: ["company-enrichment"],
        notes: [
            "3 credits when the call returns technologies. An empty page " +
            "costs nothing.",
        ],
    },
    request: { method: "GET", path: "/technologies" },
    input: {
        schema: { queryParams: zJobsPipeTechnologiesQuery },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 3 },
            label: "page with technologies",
            description:
                "3 credits for a page that lists technologies; an empty page " +
                "costs nothing",
        },
        /** One page. */
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** JobsPipe sends no receipt here: 1 when `data` lists a technology.
         *  Should one come, the receipt ÷ 3 credits is the units. */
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
            return {
                counts: {
                    RESULT: Array.isArray(body.data) && body.data.length > 0
                        ? 1
                        : 0,
                },
            };
        },
    },
});
