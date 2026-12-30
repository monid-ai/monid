import { z } from "zod";

/**
 * khadinakbar/github-deep-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/khadinakbar~github-deep-scraper/builds/default →
 * actorDefinition.input) on 2026-12-30 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zGithubDeepScraperBody = z.object({
    mode: z.enum([
        "repo",
        "repo-search",
        "issues",
        "issue-search",
        "prs",
        "code-search",
        "contributors",
        "releases",
        "readme",
        "commits",
        "dependencies",
        "discussions",
        "user",
        "user-search",
        "audience",
        "trending",
        "trending-developers",
        "files",
        "user-activity",
        "user-contributions",
        "user-prs",
        "org-from-domain",
    ]).describe(
        "Pick one. Repository modes (repo, issues, prs, contributors, releases, readme, commits, dependencies, discussions) need 'repo' or 'repos'. Search modes (repo-search, issue-search, code-search, user-search) need 'query', 'queries' or a filter box. 'user' needs 'user' or 'users'. 'audience' lists f...",
    ),
    repo: z.string().describe(
        "One repository as 'owner/name' or a full GitHub link, e.g. 'facebook/react'. Used by the repository modes, by 'audience' with type 'forks', and as a 'repo:' limit in issue-search and code-search.",
    ).optional(),
    repos: z.array(z.string()).describe(
        "Many repositories, each 'owner/name' or a full link. Works with 'repo'. Up to 500 per run; duplicates removed; a bad entry becomes a free notice row and the run continues. One start fee covers the whole list.",
    ).optional(),
    user: z.string().describe(
        "One GitHub login, e.g. 'torvalds' or 'vercel'. Used by 'user' and by 'audience' (followers, following, org-members).",
    ).optional(),
    users: z.array(z.string()).describe(
        "Many GitHub logins. Works with 'user'. Up to 500 per run; duplicates removed.",
    ).optional(),
    query: z.string().describe(
        "Search text for repo-search, issue-search, code-search and user-search. GitHub search terms work too (language:, stars:>, org:, label:, is:pr, location:). The filter boxes below are added to it, so a query can be left empty when a filter is set.",
    ).optional(),
    queries: z.array(z.string()).describe(
        "Several searches in one run, each read in turn. Works with 'query'. The filter boxes apply to every query.",
    ).optional(),
    maxResults: z.number().int().min(1).max(50000).describe(
        "Most rows saved in the whole run, across every target. Each row is one 'result' or 'deep-result' event (see Pricing). Notice rows are free. Searches above 1,000 results are split by creation date automatically. Default 50, up to 50,000.",
    ).optional(),
    maxResultsPerTarget: z.number().int().min(1).max(50000).describe(
        "Most rows per repository, user, query or language in a list, so one big target cannot use the whole run. Empty means the same as 'Maximum rows'. Most 50,000.",
    ).optional(),
    startPage: z.number().int().min(1).describe(
        "Resume a stopped run from this page of 100 (the OUTPUT record gives 'resume.startPage'). Applies to the first target only. Leave at 1 for a normal run.",
    ).optional(),
    language: z.string().describe(
        "Programming language, e.g. 'python', 'rust', 'typescript'. Filters repo-search, user-search, issue-search, code-search and the trending pages.",
    ).optional(),
    minStars: z.number().int().min(0).describe(
        "repo-search only: keep repositories with at least this many stars.",
    ).optional(),
    topics: z.array(z.string()).describe(
        "repo-search: repositories tagged with every topic listed (e.g. 'llm'). trending: keep repositories with any of these topics.",
    ).optional(),
    pushedAfter: z.string().describe(
        "repo-search: only repositories with code pushed on or after this date, e.g. '2026-06-01'.",
    ).optional(),
    createdAfter: z.string().describe(
        "repo-search, user-search and issue-search: only items created on or after this date, e.g. '2025-01-01'.",
    ).optional(),
    excludeForks: z.boolean().describe(
        "repo-search: leave out forked repositories.",
    ).optional(),
    excludeArchived: z.boolean().describe(
        "repo-search: leave out archived (read-only) repositories.",
    ).optional(),
    location: z.string().describe(
        "user-search: place written on the profile, e.g. 'Berlin' or 'Pakistan'.",
    ).optional(),
    minFollowers: z.number().int().min(0).describe(
        "user-search: keep people with at least this many followers.",
    ).optional(),
    labels: z.array(z.string()).describe(
        "issues and issue-search: only issues with these labels, e.g. 'bug', 'good first issue'.",
    ).optional(),
    codeFilename: z.string().describe(
        "code-search: only files with this name, e.g. 'package.json'.",
    ).optional(),
    codePath: z.string().describe(
        "code-search: only files under this folder, e.g. 'src/'.",
    ).optional(),
    sort: z.enum([
        "best-match",
        "stars",
        "forks",
        "updated",
        "help-wanted-issues",
        "followers",
        "repositories",
        "joined",
        "comments",
        "reactions",
        "created",
        "interactions",
    ]).describe(
        "Search order. Repositories default to most stars. A choice that does not fit the search type falls back to best match and the run says so.",
    ).optional(),
    order: z.enum(["desc", "asc"]).describe(
        "Direction for 'Sort search by'.",
    ).optional(),
    timeframe: z.enum(["daily", "weekly", "monthly"]).describe(
        "trending and trending-developers: today, this week or this month.",
    ).optional(),
    languages: z.array(z.string()).describe(
        "trending and trending-developers: several language pages in one run, e.g. ['python','rust']. Empty means all languages.",
    ).optional(),
    spokenLanguage: z.string().describe(
        "trending: two-letter code of the README language, e.g. 'en', 'zh', 'es'.",
    ).optional(),
    aiOnly: z.boolean().describe(
        "trending: keep repositories whose name, description or topics mention AI, LLMs, agents, MCP, RAG and similar.",
    ).optional(),
    state: z.enum(["open", "closed", "all"]).describe(
        "issues, prs and issue-search: open, closed or all. Default open.",
    ).optional(),
    since: z.string().describe(
        "issues, prs and commits: only items updated or made on or after this date, e.g. '2026-01-01'.",
    ).optional(),
    includeComments: z.boolean().describe(
        "issues and prs: add the comment thread to each row. These rows bill as 'deep-result'.",
    ).optional(),
    includeReviews: z.boolean().describe(
        "prs: add review verdicts and reviewers. These rows bill as 'deep-result'.",
    ).optional(),
    includeFiles: z.boolean().describe(
        "commits: add the changed files and line counts. These rows bill as 'deep-result'.",
    ).optional(),
    publishedSince: z.string().describe(
        "releases: only releases published on or after this date.",
    ).optional(),
    includePrereleases: z.boolean().describe(
        "releases: keep beta and release-candidate versions.",
    ).optional(),
    path: z.string().describe(
        "files: one file or a folder to read, e.g. 'src' or 'package.json'. Empty reads every text file of the repository. Pictures, archives and other binary files are left out and not charged.",
    ).optional(),
    ref: z.string().describe(
        "files: branch, tag or commit to read. Empty uses the repository's main branch.",
    ).optional(),
    maxFileChars: z.number().int().min(1).max(1000000).describe(
        "files: longer files are cut to this many characters (the row says truncated: true). Empty means 100,000. Most 1,000,000.",
    ).optional(),
    year: z.number().int().min(2008).describe(
        "user-contributions: the year of the contribution graph, from 2008 (minimum) to this year. Empty or a later year means this year.",
    ).optional(),
    domain: z.string().describe(
        "org-from-domain: a company website such as 'stripe.com'. Finds the GitHub organisation that lists this website or an email at it, then its public repositories.",
    ).optional(),
    domains: z.array(z.string()).describe(
        "org-from-domain: many company websites. Up to 100 per run (more are left out); duplicates removed.",
    ).optional(),
    audienceType: z.enum(["followers", "following", "org-members", "forks"])
        .describe(
            "audience: which list to collect. followers, following and org-members use 'user'/'users'; forks uses 'repo'/'repos'.",
        ).optional(),
    includeOwnerDetails: z.boolean().describe(
        "Repository rows: add the owner's name, company, location, website, followers and verified flag. Standard price.",
    ).optional(),
    includeReadme: z.boolean().describe(
        "Repository rows: add the README text (up to 100,000 characters). Standard price.",
    ).optional(),
    includeHealth: z.boolean().describe(
        "Repository rows: add a health block (CI pass rate, release rhythm, issue backlog, security advisories, contributor spread) and a 0-100 health score. These rows bill as 'deep-result'.",
    ).optional(),
    includeProfileExtras: z.boolean().describe(
        "People rows: add social accounts, organisations, pinned repositories, contributions in the last year, top languages, total stars and a 0-100 developer score. Standard price; a little slower.",
    ).optional(),
    includeCommitEmails: z.boolean().describe(
        "People rows: add the email address the person published in their own public commits, when there is one. These rows bill as 'deep-result'. Use it lawfully: follow privacy and anti-spam rules where you and the people live.",
    ).optional(),
    monitor: z.boolean().describe(
        "Remember rows between runs and mark each as NEW, CHANGED or UNCHANGED, with star, fork, issue and follower changes. Good for scheduled runs.",
    ).optional(),
    monitorName: z.string().describe(
        "Optional name for this tracked list, so different schedules keep separate memories. Empty means it is named after the input.",
    ).optional(),
    onlyChanges: z.boolean().describe(
        "With tracking on: skip unchanged rows. Skipped rows are free.",
    ).optional(),
});
