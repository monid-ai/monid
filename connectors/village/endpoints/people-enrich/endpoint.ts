import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zPricedMode } from "../../schema/common.ts";
import {
    zPeopleEnrichByLinkedinUrl,
    zPeopleEnrichByUrl,
} from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Village Person Enrichment",
        summary:
            "A person's profile from their LinkedIn URL: headline, current job, full work and education history.",
        description: "Resolve a LinkedIn profile URL into a structured " +
            "profile: full name, headline, location, photo, the current " +
            "job with its company (name, domain, industry, size), every " +
            "past job with dates and descriptions, and education " +
            "(school, degree, field, dates). mode realtime_only fetches " +
            "the profile live from public LinkedIn data, so it is current; " +
            "mode cached_only answers free from the profiles Village " +
            "already holds and 404s when it holds none — try it first when " +
            "freshness does not matter. No email or phone: use Village " +
            "Find Email for the address.",
        docsUrl: "https://docs.village.ai/api-reference/people/enrich-person",
        categories: ["people-enrichment", "linkedin"],
        notes: [
            "mode realtime_only costs 1 credit when the fetch returns a " +
            "profile; mode cached_only is never billed. A 404 (no profile) " +
            "is free.",
            "Village's own default mode, cached_first, is not offered: its " +
            "answer does not say whether it was fetched live (billed) or " +
            "already held by Village (free).",
        ],
    },
    request: { method: "POST", path: "/v2/people/enrich" },
    input: {
        schema: {
            body: z.union([
                zPeopleEnrichByLinkedinUrl.extend({ mode: zPricedMode }),
                zPeopleEnrichByUrl.extend({ mode: zPricedMode }),
            ]).describe(
                "Send linkedin_url or url (not both), and mode.",
            ),
        },
    },
    usage: {
        /** "Enrich a person: 1 if fetched in real time. Cached is free"
         *  (price sheet, 2026-12-15). A 2xx here always carries a profile
         *  (a miss is a 404, zero-billed by the engine), so the count is
         *  the caller's mode: realtime_only fetched live and Village billed
         *  it; cached_only never fetches and Village never bills it. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "real-time profiles",
            description: "profiles fetched live (mode realtime_only)",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => ({
            counts: {
                RESULT: data.input.body.mode === "realtime_only" ? 1 : 0,
            },
        }),
        evidence: ({ data }) => ({
            counts: {
                RESULT: data.input.body.mode === "realtime_only" ? 1 : 0,
            },
        }),
    },
});
