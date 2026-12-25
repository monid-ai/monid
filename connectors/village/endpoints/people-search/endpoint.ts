import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zGlobalCounts } from "../../schema/common.ts";
import { zPeopleSearchBody } from "./schema/inputs.ts";

// The network inputs are NOT carried: every Monid caller shares one Village
// key, so `scope: "network"`, network filters, saved lists and a network
// count would all answer from the key owner's own network. Omitted from the
// binding, `.strict()` rejects them before the wire; `toRequest` pins
// `scope: "global"`. `stream` (SSE) is not a JSON answer the engine reads.
const zSearchInput = zPeopleSearchBody.omit({
    scope: true,
    specific_list_data: true,
    network_filters: true,
    list_filter: true,
    stream: true,
}).extend({ include_counts: zGlobalCounts.optional() });

export default defineEndpoint({
    meta: {
        displayName: "Village People Search",
        summary:
            "Search everyone Village knows in plain language or with exact filters; billed per result.",
        description: "Find people by job title, seniority, company, " +
            "industry, location, school, skills or career history, from a " +
            "plain-language prompt ('product managers at fintech startups " +
            "in Berlin') or from structured filters applied exactly. " +
            "Searches all of Village's global people data (not a personal " +
            "network). Each result carries name, headline, LinkedIn URL, " +
            "location, the job that matched with its company, and a " +
            "profile photo; no email or phone: pass a result's " +
            "linkedin_url to Village Find Email for that. Pages of up to " +
            "100 with a cursor. Built for lead lists, candidate shortlists " +
            "and account mapping. A search usually takes 20-60 s.",
        docsUrl: "https://docs.village.ai/api-reference/people/search-people",
        categories: ["people-enrichment"],
        // The prompt-or-filters rule is NOT here: it survives into the
        // compiled input schema as an `anyOf` (clay D13).
        notes: [
            "Billed per result returned: 1 credit per 5 results, rounded " +
            "up once per call (2 credits per 10). A search with no results " +
            "is free.",
            "To page, send pagination.cursor back as cursor with the SAME " +
            "prompt and filters.",
            "Complex prompts usually take 20-60 s; wait rather than retry.",
        ],
    },
    request: { method: "POST", path: "/v2/people/search" },
    // A prompt or filters is OUR rule as a union (it survives compilation
    // as `anyOf`); `limit` REQUIRED on both arms (design D25 — it is the
    // estimate's whole basis, so the caller states it).
    input: {
        schema: {
            body: z.union([
                zSearchInput.required({ prompt: true, limit: true }),
                zSearchInput.required({ filters: true, limit: true }),
            ]).describe(
                "Send a prompt, filters, or both, plus limit.",
            ),
        },
        /** Pin the global scope: the caller cannot send `scope` (the
         *  binding omits it), so the merge only ever adds it. */
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, { scope: "global" }),
        }),
    },
    usage: {
        /** "Search people: 2 per 10 results; free if nothing comes back"
         *  (price sheet, 2026-12-15). Village's own fold is
         *  ceil(0.2 × results) once per call, which is exactly
         *  ceil(results / 5) × 1 — so `every: 5, amount: 1`, not
         *  `every: 10, amount: 2` (that would bill 15 results as 4). */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            every: 5,
            label: "results",
            description: "people returned in data[]",
            consumes: { credit: "default", amount: 1 },
        },
        /** The caller-stated limit IS the result promise (typed read of
         *  the pre-toRequest validated input — design D25). */
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.body.limit },
        }),
        /** Results actually delivered: a 200 with no match carries an
         *  empty `data` array — 0 results, 0 credits. */
        evidence: ({ data, utils }) => ({
            counts: {
                RESULT: utils.json.optionalLen(data.output, "$.data") ?? 0,
            },
        }),
    },
});
