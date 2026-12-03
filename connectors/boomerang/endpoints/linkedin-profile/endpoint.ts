import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zLinkedinProfileBody } from "./schema/inputs.ts";

/** Boomerang Profiles, one LinkedIn member — `enrichment.profiles.single`
 *  with `options.entity: profiles`. Async (provider lifecycle). */
export default defineEndpoint({
    meta: {
        displayName: "Enrich LinkedIn Profile",
        summary: "Get a LinkedIn member's full profile from their profile URL.",
        description: "Enrich one LinkedIn member from their profile URL. " +
            "Returns { id, status, found, creditsUsed, outputJson: [ { " +
            "firstName, lastName, headline, summary, location, " +
            "positions[], schools[], skills[], languages[], " +
            "followerCount, connections_count, linkedInUrl, " +
            "publicIdentifier, photoUrl, is_open_to_work, ... } ] }. " +
            "Charged only when the profile is found (found: 1); a profile " +
            "that does not exist or is private completes with found: 0 " +
            "and is free. Suited for qualifying a lead, checking a " +
            "person's current role, and anchoring further enrichment — " +
            "pass the same URL to email-find-linkedin or phone-find. For " +
            "a company page use the linkedin/company endpoint instead.",
        docsUrl: "https://app.theboomerang.co/docs/api#tag/profiles",
        categories: ["people-enrichment", "linkedin"],
        notes: [
            "Typically completes in 15-60 seconds.",
        ],
    },
    endpoint: "/linkedin/profile",
    request: { method: "POST", path: "/requests/single" },
    input: {
        schema: { body: zLinkedinProfileBody },
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, {
                type: "enrichment.profiles.single",
                options: { entity: "profiles" },
            }),
        }),
    },
    usage: {
        /** USD 0.005 per profile found — Boomerang's list rate (GET
         *  /api/v1/pricing, 2026-12-04; observed on a live hit
         *  2026-11-20). A miss draws nothing. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "profiles found",
            consumes: { credit: "default", amount: 0.005 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const found = utils.json.optionalGet(data.output, "$.found");
            return {
                counts: {
                    RESULT: typeof found === "number" && found > 0 ? 1 : 0,
                },
            };
        },
    },
});
