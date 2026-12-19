import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zSherlockBody } from "./schema/inputs.ts";
import { zSherlockOutput } from "./schema/output.ts";

export default defineEndpoint({
    meta: {
        displayName: "Find Public Profiles by Username",
        summary:
            "Check whether an authorized handle appears on public profile pages.",
        description:
            "Checks the supplied handles on sites chosen from the Sherlock list of 413 non-adult " +
            "sites (25 top-ranked sites by default, at most 50 per request). A match is " +
            "evidence of handle use on a site, not proof that two profiles belong to the same person.",
        docsUrl: "https://apify.com/ntriqpro/sherlock-username-osint",
        categories: ["web-search"],
        notes: [
            "Check only handles you own or are authorized to check.",
            "The estimate is a ceiling: one match per handle and selected site, plus one completed scan per handle. " +
            "The largest request (5 handles on 50 sites) is bounded at 255 events, about 3.3 USD at GOLD rates.",
            "Apify bills one event per delivered match and one per completed handle scan, including no matches.",
        ],
    },
    endpoint: "/ntriqpro/sherlock-username-osint",
    request: {
        method: "POST",
        path: "/v2/acts/ntriqpro~sherlock-username-osint/runs",
    },
    timeouts: { runMs: 3_600_000 },
    input: { schema: { body: zSherlockBody } },
    output: { schema: zSherlockOutput },
    usage: {
        // Effective 2026-11-24 card at GOLD rates, checked 2026-12-18.
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                account_found: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "public profile match",
                    consumes: { credit: "default", amount: 0.013 },
                },
                username_checked: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "completed username scan",
                    consumes: { credit: "default", amount: 0.013 },
                },
            },
        },
        estimate: ({ data }) => ({
            counts: {
                account_found: data.input.body.usernames.length *
                    data.input.body.sites.length,
                username_checked: data.input.body.usernames.length,
            },
        }),
        evidence: ({ data }) => {
            // Actor src/_deliver.js: one fee with the first delivered result
            // for each handle, plus one fee for each delivered Claimed row.
            const rows = Array.isArray(data.output) ? data.output : [];
            let matches = 0;
            const checked: string[] = [];
            for (const row of rows) {
                // Notice rows carry a null username, so read the fields defensively.
                const fields = (row ?? {}) as Record<string, unknown>;
                const status = fields.status;
                const username = fields.username;
                if (typeof username !== "string" || !username) continue;
                if (status === "Claimed") matches += 1;
                if (
                    (status === "Claimed" || status === "No accounts found") &&
                    !checked.includes(username)
                ) {
                    checked.push(username);
                }
            }
            return {
                counts: {
                    account_found: matches,
                    username_checked: checked.length,
                },
            };
        },
    },
});
