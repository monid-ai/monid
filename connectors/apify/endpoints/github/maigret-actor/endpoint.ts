import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zMaigretBody } from "./schema/inputs.ts";
import { zMaigretOutput } from "./schema/output.ts";

export default defineEndpoint({
    meta: {
        displayName: "Find Profiles by Username (Maigret)",
        summary:
            "Check whether an authorized handle appears on up to 500 top-ranked profile sites.",
        description:
            "Searches the supplied handles on the top N sites of the Maigret list (100 by default, " +
            "at most 500). A match is evidence of handle use on a site, " +
            "not proof that two profiles belong to the same person.",
        docsUrl: "https://apify.com/ntriqpro/maigret-actor",
        categories: ["web-search"],
        notes: [
            "Check only handles you own or are authorized to check.",
            "The estimate is a ceiling: one match per handle and searched site, one completed search per handle, one run fee.",
            "The largest request (5 handles on 500 sites) is bounded at 2,506 events, about 26.13 USD at GOLD rates.",
            "A search where almost no site answered is not billed as completed; notices stay in the output.",
        ],
    },
    endpoint: "/ntriqpro/maigret-actor",
    request: {
        method: "POST",
        path: "/v2/acts/ntriqpro~maigret-actor/runs",
    },
    timeouts: { runMs: 3_600_000 },
    input: { schema: { body: zMaigretBody } },
    output: { schema: zMaigretOutput },
    usage: {
        // Effective 2026-12-11 card at GOLD rates, checked 2026-12-18.
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                run_started: {
                    kind: UsageModelKind.PER_CALL,
                    label: "run fee",
                    description: "charged once per run",
                    consumes: { credit: "default", amount: 0.0026 },
                },
                profile_found: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "profile match",
                    consumes: { credit: "default", amount: 0.0104 },
                },
                username_checked: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "completed username search",
                    consumes: { credit: "default", amount: 0.026 },
                },
            },
        },
        estimate: ({ data }) => ({
            counts: {
                profile_found: data.input.body.usernames.length *
                    data.input.body.topSites,
                username_checked: data.input.body.usernames.length,
            },
        }),
        evidence: ({ data }) => {
            // Actor src/main.js: one fee per delivered Claimed row, and one
            // fee per username whose search delivered a Claimed row, a
            // "No results" row not marked searchFeeCharged:false, or a
            // "Charging limit reached" row marked searchFeeCharged:true (the
            // limit paid the search fee but not a profile).
            const rows = Array.isArray(data.output) ? data.output : [];
            let matches = 0;
            const checked: string[] = [];
            for (const row of rows) {
                // Notice rows carry a null username, so read the fields defensively.
                const fields = (row ?? {}) as Record<string, unknown>;
                const status = fields.status;
                const username = fields.username;
                if (typeof username !== "string" || !username) continue;
                const unfeed = fields.searchFeeCharged === false;
                if (status === "Claimed") matches += 1;
                if (
                    (status === "Claimed" ||
                        (status === "No results" && !unfeed) ||
                        (status === "Charging limit reached" &&
                            fields.searchFeeCharged === true)) &&
                    !checked.includes(username)
                ) {
                    checked.push(username);
                }
            }
            return {
                counts: {
                    profile_found: matches,
                    username_checked: checked.length,
                },
            };
        },
    },
});
