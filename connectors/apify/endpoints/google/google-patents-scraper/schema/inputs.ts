import { z } from "zod";

/**
 * khadinakbar/google-patents-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/khadinakbar~google-patents-scraper/builds/default →
 * actorDefinition.input) on 2026-12-30 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zGooglePatentsScraperBody = z.object({
    mode: z.enum([
        "search",
        "details",
        "byAssignee",
        "byInventor",
        "family",
        "citationNetwork",
    ]).describe(
        "What to do. 'search' = keyword search (one or many queries, or Google Patents search links). 'details' = full patent page for known patent numbers or links. 'byAssignee' = patents owned by one or more companies. 'byInventor' = patents by one or more people. 'family' = every country version of an ...",
    ),
    searchQuery: z.string().describe(
        "Keywords for Google Patents search, same syntax as patents.google.com (AND, OR, quoted phrases, wildcards). Used in mode 'search'. Example: 'solid state battery electrolyte'. For several searches in one run use searchQueries. Not a patent number: for known numbers use mode 'details'.",
    ).optional(),
    searchQueries: z.array(z.string()).describe(
        "Extra keyword searches run in the same run, one per line, each with the same filters. Used in mode 'search'. Up to 100 searches per run; maxResults counts all of them together. Example: 'perovskite solar cell', 'sodium ion battery'.",
    ).optional(),
    searchUrls: z.array(z.string()).describe(
        "Paste search links from patents.google.com (the address bar after you search). Every filter in the link is kept. Used in mode 'search'. Up to 100 links per run. Example: https://patents.google.com/?q=(drone+delivery)&country=US&before=priority:20200101",
    ).optional(),
    patentIds: z.array(z.string()).describe(
        "Patent numbers or patent page links. Required for modes 'details', 'family' and 'citationNetwork'. Examples: 'US10000000B2', 'EP3000000B1', 'WO2018000000A1', 'CN111111111A' or https://patents.google.com/patent/US10000000B2/en. Up to 1,000 per run. Not keywords: for searches use mode 'search'.",
    ).optional(),
    assigneeName: z.string().describe(
        "Company / organization name that owns the patents. Used when mode='byAssignee'. Free-text matched against Google Patents' normalized assignee field. Example: 'Apple Inc.' or 'Tesla Motors' or 'OpenAI'. NOT a person — for individuals use mode='byInventor'.",
    ).optional(),
    assigneeNames: z.array(z.string()).describe(
        "Extra company names for mode 'byAssignee', each searched separately in the same run. Up to 100 per run. Example: 'Toyota', 'Samsung SDI'.",
    ).optional(),
    inventorName: z.string().describe(
        "Inventor full name. Used when mode='byInventor'. Free-text matched against Google Patents' inventor field. Example: 'Geoffrey Hinton' or 'Elon Musk'. NOT a company — for organizations use mode='byAssignee'.",
    ).optional(),
    inventorNames: z.array(z.string()).describe(
        "Extra inventor names for mode 'byInventor', each searched separately in the same run. Up to 100 per run. Example: 'Yann LeCun'.",
    ).optional(),
    maxResults: z.number().int().min(1).max(5000).describe(
        "Most patent rows to return in total, from 1 to 5,000. Default 50. Searches with more than 1,000 matches are read in date slices, so you can get past Google's 1,000-result page limit. On the Apify Free plan each run returns up to 10 rows. In citationNetwork mode this caps all steps together.",
    ).optional(),
    enrichmentDepth: z.enum(["basic", "deep"]).describe(
        "'basic' (default) = search fields: number, title, snippet, dates, status, country, assignee, inventors, figures, PDF link, family country status. 'deep' = also opens each patent page: abstract, claims, CPC classes, citations with examiner marks, similar patents, legal events, legal status and exp...",
    ).optional(),
    includeDescription: z.boolean().describe(
        "Deep rows only. Adds the patent's full description text (often 20,000 to 200,000 characters, cut at 200,000). Makes rows much larger. Off by default; no extra charge.",
    ).optional(),
    countryCodes: z.array(z.string()).describe(
        "Only patents from these offices, two-letter codes. Default: all. Common: US, EP, WO, JP, CN, KR, DE, GB, FR, CA, AU. Several codes match any of them. Ignored in modes details, family and citationNetwork.",
    ).optional(),
    cpc: z.array(z.string()).describe(
        "Only patents in these CPC classes (all must match). Examples: 'H01M' (batteries), 'H01M10/0562', 'G06N3' (neural networks). Up to 100 codes.",
    ).optional(),
    dateFrom: z.string().describe(
        "Earliest date, YYYY-MM-DD, of the date type you pick below (publication by default). Example: 2020-01-01. Empty = no lower limit.",
    ).optional(),
    dateTo: z.string().describe(
        "Latest date, YYYY-MM-DD, of the date type you pick below. Example: 2025-12-31. Empty = up to today.",
    ).optional(),
    dateType: z.enum(["publication", "filing", "priority"]).describe(
        "Which date 'Date from' and 'Date to' use, and which date long searches are sliced by: publication (default), filing or priority.",
    ).optional(),
    sortBy: z.enum(["relevance", "new", "old"]).describe(
        "Order of search results: most relevant (Google's order), newest first or oldest first.",
    ).optional(),
    status: z.enum(["ANY", "GRANT", "APPLICATION"]).describe(
        "Filter by grant status. 'ANY' (default) returns both granted patents and pending applications. 'GRANT' = issued patents only. 'APPLICATION' = published applications only.",
    ).optional(),
    patentType: z.enum(["ANY", "PATENT", "DESIGN", "OTHER"]).describe(
        "Filter by patent type. 'ANY' (default) returns all types. 'PATENT' = utility patents (inventions). 'DESIGN' = design patents (ornamental designs). 'OTHER' = plant patents and other.",
    ).optional(),
    litigation: z.enum(["ANY", "YES", "NO"]).describe(
        "Filter by whether Google Patents lists court cases for the patent.",
    ).optional(),
    documentLanguages: z.array(z.string()).describe(
        "Only documents published in these languages, as Google names them: ENGLISH, GERMAN, CHINESE, JAPANESE, KOREAN, FRENCH, SPANISH, RUSSIAN and more. Default: all.",
    ).optional(),
    language: z.string().describe(
        "Language of the patent page text in deep rows. Default 'en' (Google's English translation where the original is not English). Use 'de', 'ja', 'zh' and so on for the original text.",
    ).optional(),
    citationDirection: z.enum(["backward", "forward", "both"]).describe(
        "Which citations to follow when mode='citationNetwork'. 'backward' = patents that this seed cites (prior art). 'forward' = patents that cite this seed (later art). 'both' (default) = both directions, deduplicated.",
    ).optional(),
    citationDepth: z.number().int().min(1).max(3).describe(
        "How many hops to crawl when mode='citationNetwork'. 1 = direct citations only. 2 = citations of citations. 3 = citations of citations of citations (very large, use maxResults to cap). Default: 1.",
    ).optional(),
    monitorName: z.string().describe(
        "Turn on new-filing alerts: give this search a name (for example 'solid-state-batteries'). Each run then returns only patents published since the last run that you have not received before, and charges only for those. Works with mode search, byAssignee and byInventor. Leave empty for a normal run....",
    ).optional(),
    monitorLookbackDays: z.number().int().min(1).max(365).describe(
        "Only used when an alert name is set. On the first run, return patents published in the last this-many days. Google Patents lists new patents about 6 to 8 weeks after publication, so very short windows can be empty. Later runs automatically start from the previous run. Default 90, maximum 365.",
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "Only used if Google refuses the normal route. The run first reads through Apify's datacenter proxy, then without a proxy, and only then through this backup proxy (home-IP, US by default). Your own proxy addresses, if you add them, are used for every request instead.",
    ).optional(),
});
