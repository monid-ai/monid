import { defineProvider, presets } from "@shared/core";

/**
 * TheirStack (theirstack.com) — job postings, technographics and buying
 * intents for agents. Job postings collected from company career sites,
 * ATS platforms and job boards; the technologies and buying-intent topics
 * each company's jobs mention; and the companies behind them. JSON over
 * HTTPS against `https://api.theirstack.com`, one API key sent as
 * `Authorization: Bearer`.
 *
 * EVERY ENDPOINT IS SYNC: one request, one answer.
 *
 * BILLING — THE POOL IS THEIRSTACK API CREDITS. TheirStack meters one
 * credit balance per account and publishes what each record costs
 * (theirstack.com/en/docs/pricing/credits, read 2026-12-07):
 *
 *   - a job returned by the job search: 1 credit;
 *   - a company returned by the company search: 3 credits;
 *   - a technographics or buying-intents lookup: 3 credits per company,
 *     whatever the number of rows, and nothing when nothing comes back;
 *   - a count: 1 credit when at least one record matches, whatever the
 *     total, and nothing when none does;
 *   - the keyword and location catalogs: free.
 *
 * An error is never charged. TheirStack also states each call's charge in
 * the `X-Credits-Charged` response header, but the settle envelope carries
 * no headers and no endpoint needs a lifecycle, so the quantities are read
 * from the body (the rows on the page) and the fold is the bill.
 *
 * ERRORS: a refusal carries `{error: {code?, title, description?},
 * request_id?}`. `402` means the account behind the key has no credits
 * left; `422` names the filter to fix. `output.fromError` digests the
 * envelope; vendor non-2xx is DATA, zero usage.
 *
 * SURFACES NOT IN THIS CONNECTOR, and why:
 *   - The filters that read the account behind the key (what it revealed,
 *     its company lists, its CRM statuses), company lists, saved searches,
 *     webhooks, exports and the credit balance: one account is shared by
 *     every caller on a broker.
 *   - Datasets: bulk files delivered by signed credentials, not per call.
 */
export default defineProvider({
    name: "theirstack",
    meta: {
        displayName: "TheirStack",
        summary:
            "Job postings, technographics and buying intents: search jobs and the companies hiring, and look up any company's tech stack.",
        description: "Job postings and the companies behind them, for " +
            "agents. Search job postings from company career sites, ATS " +
            "platforms and job boards by title, description keywords, " +
            "technology, location, salary, seniority and posting date; " +
            "find companies by the technologies they use, the roles they " +
            "hire for, industry, size, revenue and funding; and look up " +
            "the tech stack or buying-intent topics of any company from " +
            "the jobs it posts. A job costs 1 credit and a company 3; " +
            "counts cost 1 credit only when something matches; the " +
            "technology and location catalogs are free.",
        homepageUrl: "https://theirstack.com",
        docsUrl: "https://theirstack.com/en/docs/api-reference",
        categories: ["jobs", "company-enrichment"],
        notes: [
            "A refusal is charged nothing. `402` means the account has no " +
            "credits left; `422` carries `title` and `description` naming " +
            "the filter to fix.",
            "Technology and buying-intent filters take slugs: look them up " +
            "for free with `theirstack#v0/catalog/keywords`. City and " +
            "region filters take location ids from the free " +
            "`theirstack#v0/catalog/locations`.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.theirstack.com" },
    /** A search over a wide filter (a long posting window, many
     *  description patterns) can take tens of seconds. */
    timeouts: { requestMs: 90_000, runMs: 95_000 },
    usage: {
        /** THE credit system (design D26): TheirStack meters one balance
         *  of API credits per account; each billed endpoint pins its own
         *  lines against it. */
        credits: {
            default: {
                label: "TheirStack API credits",
                description: "the account's API credit balance; 1 credit " +
                    "per job, 3 per company or company lookup",
            },
        },
    },
    output: {
        /** TheirStack's error envelope is `{error: {code?, title,
         *  description?}, request_id?}`. `title` is the short reason and
         *  `description` the detail (which filter, what to send instead). */
        fromError: ({ data, utils }) => {
            const title = utils.json.optionalGet(data.output, "$.error.title");
            const description = utils.json.optionalGet(
                data.output,
                "$.error.description",
            );
            const code = utils.json.optionalGet(data.output, "$.error.code");
            const parts = [title, description].filter((part) =>
                typeof part === "string" && part !== ""
            );
            return {
                message: parts.length > 0
                    ? parts.join(": ")
                    : "TheirStack API error",
                ...(typeof code === "string" ? { code } : {}),
                raw: data.output,
            };
        },
    },
});
