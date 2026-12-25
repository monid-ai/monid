import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zPricedMode } from "../../schema/common.ts";
import { zByEmailBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Village Reverse Email Lookup",
        summary:
            "Who an email address belongs to: their LinkedIn profile, current job and history.",
        description: "Find the person behind an email address, for example " +
            "from a sign-up, an inbound reply or a CRM row. Returns the " +
            "same profile as Village Person Enrichment: full name, " +
            "headline, LinkedIn URL, location, photo, current job and " +
            "company, work and education history. mode realtime_only " +
            "identifies the owner (asking a data provider when Village " +
            "does not know the address) and fetches their profile live; " +
            "mode cached_only answers free from addresses and profiles " +
            "Village already holds and 404s otherwise. An unknown address " +
            "is a 404 and costs nothing.",
        docsUrl:
            "https://docs.village.ai/api-reference/people/reverse-lookup-by-email",
        categories: ["people-enrichment"],
        notes: [
            "mode realtime_only costs 2 credits when a person is found (1 " +
            "per person found plus 1 for the real-time profile fetch); mode " +
            "cached_only is never billed. No match (404) is free.",
            "Village's own default mode, cached_first, is not offered: its " +
            "answer does not say whether it was fetched live (billed) or " +
            "already held by Village (free).",
            "mode realtime_only bills 2 credits even when Village already " +
            "resolved the address before (Village then charges only 1); " +
            "the answer does not say which happened.",
        ],
    },
    request: { method: "POST", path: "/v2/people/enrich/by-email" },
    input: { schema: { body: zByEmailBody.extend({ mode: zPricedMode }) } },
    usage: {
        /** "Find a person from an email: 1 per person found, plus 1 if
         *  their profile is fetched in real time; no match free" (price
         *  sheet, 2026-12-15). Two lines, so a COMPOSITE: `person` (the
         *  owner identified) and `realtime_profile` (the live fetch).
         *  A 2xx always carries a person (no match is a 404). With
         *  realtime_only both lines count 1; with cached_only Village
         *  never calls a provider and never bills, so both count 0.
         *  Village waives the `person` credit for an address it resolved
         *  before; the answer does not say so, so realtime_only bills
         *  the published 2 (see the PR notes). */
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                person: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "people found",
                    consumes: { credit: "default", amount: 1 },
                },
                realtime_profile: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "real-time profiles",
                    consumes: { credit: "default", amount: 1 },
                },
            },
        },
        estimate: ({ data }) => {
            const n = data.input.body.mode === "realtime_only" ? 1 : 0;
            return { counts: { person: n, realtime_profile: n } };
        },
        evidence: ({ data }) => {
            const n = data.input.body.mode === "realtime_only" ? 1 : 0;
            return { counts: { person: n, realtime_profile: n } };
        },
    },
});
