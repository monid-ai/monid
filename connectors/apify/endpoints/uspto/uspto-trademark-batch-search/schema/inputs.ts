import { z } from "zod";

/**
 * khadinakbar/uspto-trademark-batch-search — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/khadinakbar~uspto-trademark-batch-search/builds/default →
 * actorDefinition.input) on 2026-12-30 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zUsptoTrademarkBatchSearchBody = z.object({
    searchTerms: z.array(z.string()).describe(
        "Words or phrases to check against USPTO wordmarks, for example 'star wars' or 'just do it'. Each term is searched separately, up to 100 per run. Use this for POD/brand clearance, not for patent search and not for downloading TSDR prosecution PDFs.",
    ).optional(),
    serialNumbers: z.array(z.string()).describe(
        "USPTO serial numbers to look up exactly, such as 74612654. Accepts 7-8 digits, an SN prefix, or a TSDR URL with caseNumber. Maximum 100 per run. Use this when you already know the filing number; do not put brand phrases here.",
    ).optional(),
    registrationNumbers: z.array(z.string()).describe(
        "USPTO registration numbers to look up exactly, such as 2239077 or RN:2239077. Maximum 100 per run. This is the registration identifier on a live or dead certificate, not the 8-digit serial number.",
    ).optional(),
    ownerNames: z.array(z.string()).describe(
        "Owner or applicant names to search, for example 'Nike, Inc.'. Capitals, accents and punctuation do not matter. Returns that owner's marks subject to status and class filters. Maximum 50 per run. This is an owner-portfolio search, not a goods/services keyword search.",
    ).optional(),
    goodsServicesTerms: z.array(z.string()).describe(
        "Words to find inside the goods and services text of marks, for example 'phone case' or 'hair oil'. Combine with niceClasses to stay in one class (class 9 for phone cases). Each value is one search, at least 3 characters, up to 50 per run. Returns marks whose goods/services text contains the phrase.",
    ).optional(),
    attorneyNames: z.array(z.string()).describe(
        "Names of trademark lawyers to search, for example 'Erik M. Pelton'. Returns the marks where that person is the attorney of record, subject to the status, class and filing-date filters. Each name is one search, at least 3 characters, maximum 50 per run. Off when empty.",
    ).optional(),
    statusFilter: z.enum(["live", "pending", "registered", "dead", "all"])
        .describe(
            "Which USPTO live/dead states to return. Default live includes registered and pending filings and is the usual POD clearance filter. pending is live-but-unregistered; dead is abandoned/cancelled/expired; all includes history. This is not a legal-risk score.",
        ).optional(),
    niceClasses: z.string().describe(
        "Optional comma-separated Nice Classification numbers from 1 to 45, for example '25' for clothing or '25,9,18'. Leave empty to search every class. Class 25 is the common POD clothing filter; this is not a US design-code or coordinated-class filter.",
    ).optional(),
    matchMode: z.enum(["contains", "exact", "startsWith", "similar"]).describe(
        "How searchTerms are compared with USPTO wordmarks. contains (default) finds the phrase inside longer marks, so 'star wars' also returns STAR WARS GALACTIC STARCRUISER. exact returns only marks with the same words; capitals, accents and punctuation do not matter. startsWith returns marks that begi...",
    ).optional(),
    searchFiledFrom: z.string().describe(
        "Optional date (YYYY-MM-DD). Keeps only marks filed on or after this day. Works with searchTerms, ownerNames, attorneyNames and goodsServicesTerms; serial and registration lookups ignore it. Off when empty. The new-filing feed has its own dates below.",
    ).optional(),
    searchFiledTo: z.string().describe(
        "Optional date (YYYY-MM-DD). Keeps only marks filed on or before this day. Works with the same searches as 'Filed on or after'. Off when empty.",
    ).optional(),
    onlySelfFilers: z.boolean().describe(
        "Off by default. Keeps only marks with no attorney of record (self-filers, 'pro se'). Works with searchTerms, ownerNames, goodsServicesTerms and the new-filing feed; serial and registration lookups ignore it, and it cannot be combined with attorneyNames. Each row then carries noAttorneyOfRecord = ...",
    ).optional(),
    maxResultsPerTerm: z.number().int().min(1).max(50).describe(
        "Maximum matching trademark rows saved for each search term, serial, registration, or owner query (range 1 to 50, maximum 50). Default 5 keeps POD batches cheap; raise toward 50 for owner portfolios. This caps output per query, not the entire USPTO hit count.",
    ).optional(),
    maxResults: z.number().int().min(1).max(1000).describe(
        "Hard cap on dataset rows for the whole run, including CLEAR and REVIEW rows (range 1 to 1,000, maximum 1000; Free plan runs are capped at 10 rows). Default 250. Use this as the cost ceiling: each saved row is one $0.005 trademark-result event. In new-filing mode each delivered row is one 'new-fil...",
    ).optional(),
    includeClearRows: z.boolean().describe(
        "When enabled (default), a query with zero matches still writes one row with matchFound=false: recordStatus=CLEAR when nothing was found, or REVIEW when only close names were found or your filters left marks out. A 100-term batch stays complete. Turn this off when you only want matching marks. The...",
    ).optional(),
    maxConcurrency: z.number().int().min(1).max(12).describe(
        "How many USPTO queries to run in parallel (range 1 to 12, maximum 12). Leave unset to auto-scale by run size: 4 for up to 250 rows, 8 for 251-750 rows, and 12 for over 750 rows. Lower to 1 if you want strictly sequential queries.",
    ).optional(),
    includeCorrespondentEmail: z.boolean().describe(
        "Adds the correspondent email(s), attorney email and correspondent name from the public USPTO case page. Off by default. Each mark where an email is found is billed as one 'contact-email-found' event on top of the result. Slower: about 3 seconds per mark because the USPTO limits how fast its case ...",
    ).optional(),
    includeCorrespondentPhone: z.boolean().describe(
        "Adds the correspondent phone number from the public USPTO case page. Off by default. Billed as one 'contact-phone-found' event per mark where a phone number is found. About 3 seconds per mark, so about 250 marks fit in the default 15 minutes. After that, search rows are delivered without the extr...",
    ).optional(),
    includeProSeFlag: z.boolean().describe(
        "Adds noAttorneyOfRecord = true when the applicant filed without a lawyer (a 'pro se' filer), false when a lawyer is on record. Off by default. Billed as one 'pro-se-flag' event per mark. Fast: no extra USPTO page is read unless email or phone is also on.",
    ).optional(),
    includeDocumentList: z.boolean().describe(
        "Adds the list of documents filed on the case: date, type (office action, specimen, registration certificate and more), format, a short summary (has an office action, latest office action date) and links that open them on the USPTO site. Off by default. It lists documents only: the USPTO asks a pe...",
    ).optional(),
    watchForChanges: z.boolean().describe(
        "Off by default. Works with serialNumbers (up to 100). The first run returns every mark and remembers it; later runs with the same list return only marks whose status, owner, lawyer, classes, goods or key dates changed, with the changed fields and their earlier values. Each returned row is billed ...",
    ).optional(),
    watchStateStore: z.string().describe(
        "Only with the change watch. Name of the storage that remembers the last known record of each mark. Letters, digits and hyphens, up to 63 characters. Each list of serial numbers keeps its own memory inside it. Let one run finish before the next one starts with the same storage.",
    ).optional(),
    monitorNewFilings: z.boolean().describe(
        "Off by default. Switches the Actor from searching phrases to listing newly filed US trademark applications, newest filings since your last run. It remembers what it already gave you (in a named storage) and charges only for marks you have not received before, so a run with nothing new costs only ...",
    ).optional(),
    monitorKeywords: z.array(z.string()).describe(
        "Only with the new-filing feed. Keep marks whose wordmark contains any of these words (up to 20), typed with Latin letters or digits. Leave empty for every new filing in your classes. The feed has about 800 to 2,100 new applications per filing day, so use classes or keywords unless you want all of...",
    ).optional(),
    filedFrom: z.string().describe(
        "Only with the new-filing feed. Optional one-off start date (YYYY-MM-DD). When you set a date range the Actor reads exactly that range, up to 31 days, and neither reads nor changes the saved state. Leave both dates empty for the normal daily mode (first run reads the last 3 days).",
    ).optional(),
    filedTo: z.string().describe(
        "Only with the new-filing feed. Optional one-off end date (YYYY-MM-DD). See 'from date'.",
    ).optional(),
    monitorStateStore: z.string().describe(
        "Only with the new-filing feed. Name of the storage that remembers delivered marks, so repeat runs only return new ones. Default 'uspto-new-filings-state'. Different Nice class / keyword settings keep separate memories inside it. Let one run finish before the next one starts with the same storage.",
    ).optional(),
    resetMonitorState: z.boolean().describe(
        "Only with the new-filing feed. Turn on once to start again from the last 3 days. Marks delivered before may be delivered (and charged) again.",
    ).optional(),
});
