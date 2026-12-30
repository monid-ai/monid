import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zGithubDeepScraperBody } from "./schema/inputs.ts";

/**
 * khadinakbar/github-deep-scraper — Scrape GitHub Repositories, Issues and People.
 *
 * PURE DATA: the async machinery (lifecycle + fromError + the generic
 * usage.evidence) is inherited leaf-wise from the apify provider; the
 * actorId is baked into the start path (owner/name → owner~name, the
 * Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Scrape GitHub Repositories, Issues and People",
        summary: "Public GitHub data in 22 modes: repos, searches past 1,000 " +
            "results, issues, PRs, code, people, trending and more.",
        description:
            "Collects public GitHub data in one of 22 modes: repository " +
            "details, repository/issue/code/user search (past the 1,000-result " +
            "limit), issues, pull requests, commits, contributors, releases, " +
            "dependencies, discussions, files, followers and forks, trending " +
            "repositories and developers, and company-domain to organisation " +
            "lookups. Takes lists of targets and filter boxes. One row per " +
            "repository, issue, commit, user or file.",
        docsUrl: "https://apify.com/khadinakbar/github-deep-scraper",
        categories: ["github"],
        notes: [
            "Rows bill as 'deep-result' instead of 'result' in code-search " +
            "mode and when includeComments, includeReviews, includeFiles, " +
            "includeHealth or includeCommitEmails applies to the mode; those " +
            "switches default off here.",
            "maxResults is a run total across every target; notice rows are " +
            "free.",
        ],
    },
    endpoint: "/khadinakbar/github-deep-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/khadinakbar~github-deep-scraper/runs",
    },
    input: {
        schema: {
            body: zGithubDeepScraperBody.extend({
                // the limiting knob (run total), floored and capped at the
                // binding so the estimate is deducible (D25); default 50 is
                // the actor's published default, cap 5000 is ours (published
                // maximum 50,000; cheap per-row actor)
                maxResults: zGithubDeepScraperBody.shape.maxResults.unwrap()
                    .min(1).max(5000).default(50),
                // deep-result switches: off unless asked
                includeComments: zGithubDeepScraperBody.shape.includeComments
                    .unwrap().default(false),
                includeReviews: zGithubDeepScraperBody.shape.includeReviews
                    .unwrap().default(false),
                includeFiles: zGithubDeepScraperBody.shape.includeFiles
                    .unwrap().default(false),
                includeHealth: zGithubDeepScraperBody.shape.includeHealth
                    .unwrap().default(false),
                includeCommitEmails: zGithubDeepScraperBody.shape
                    .includeCommitEmails.unwrap().default(false),
            }),
        },
    },
    usage: {
        /** The WHOLE published card (design D29): every charge event the
         *  actor publishes is a line, ids normalize from the event names
         *  (D28), amounts are the Business-tier rates. */
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "actor start",
                    // vendor charge event: "apify-actor-start"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-03 GOLD tier
                    consumes: { credit: "default", amount: 0.0015 },
                },
                result: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "standard rows",
                    // vendor charge event: "result"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-03 GOLD tier
                    consumes: { credit: "default", amount: 0.000112 },
                },
                deep_result: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "deep rows",
                    description:
                        "code-search matches and rows enriched with comments, " +
                        "reviews, file diffs, health scores or commit email",
                    // vendor charge event: "deep-result"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-03 GOLD tier
                    consumes: { credit: "default", amount: 0.00048 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            // "Most rows saved in the whole run, across every target" — a
            // run total; the mode and switches pick which line it bills on
            const m = String(body.mode);
            const repoModes = [
                "repo",
                "repo-search",
                "trending",
                "org-from-domain",
            ];
            const peopleModes = [
                "user",
                "user-search",
                "audience",
                "contributors",
                "trending-developers",
            ];
            const deep = m === "code-search" ||
                (m === "commits" && body.includeFiles) ||
                (m === "prs" &&
                    (body.includeReviews || body.includeComments)) ||
                (m === "issues" && body.includeComments) ||
                (body.includeHealth && repoModes.includes(m)) ||
                (body.includeCommitEmails && peopleModes.includes(m));
            return {
                counts: {
                    result: deep ? 0 : body.maxResults,
                    deep_result: deep ? body.maxResults : 0,
                },
            };
        },
        /** OVERRIDES the provider evidence: every delivered row bills on the
         *  line the mode and switches select, except free notice rows,
         *  which carry a _note field (published dataset schema). */
        evidence: ({ data, utils }) => {
            const rows = (Array.isArray(data.output) ? data.output : [])
                .filter((row) =>
                    utils.json.optionalGet(row, "$._note") === undefined
                );
            const body = data.input.body ?? {};
            const on = (key: string) =>
                utils.json.optionalGet(body, `$.${key}`) === true;
            const m = String(utils.json.optionalGet(body, "$.mode"));
            const repoModes = [
                "repo",
                "repo-search",
                "trending",
                "org-from-domain",
            ];
            const peopleModes = [
                "user",
                "user-search",
                "audience",
                "contributors",
                "trending-developers",
            ];
            const deep = m === "code-search" ||
                (m === "commits" && on("includeFiles")) ||
                (m === "prs" &&
                    (on("includeReviews") || on("includeComments"))) ||
                (m === "issues" && on("includeComments")) ||
                (on("includeHealth") && repoModes.includes(m)) ||
                (on("includeCommitEmails") && peopleModes.includes(m));
            return {
                counts: {
                    result: deep ? 0 : rows.length,
                    deep_result: deep ? rows.length : 0,
                },
            };
        },
    },
});
