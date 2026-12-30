import { z } from "zod";

/**
 * khadinakbar/amazon-bestsellers-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/khadinakbar~amazon-bestsellers-scraper/builds/default →
 * actorDefinition.input) on 2026-12-30 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zAmazonBestsellersScraperBody = z.object({
    startUrls: z.array(z.object({ url: z.string() })).describe(
        "HTTPS Amazon ranking-chart URLs to scrape — Best Sellers, New Releases, Movers & Shakers, Most Wished For, or Gift Ideas pages (e.g. https://www.amazon.com/gp/bestsellers/electronics). Paste a category or subcategory chart URL from any of the 23 supported marketplaces, without URL credentials or ...",
    ).optional(),
    chartType: z.enum([
        "bestsellers",
        "new-releases",
        "movers-and-shakers",
        "most-wished-for",
        "gift-ideas",
    ]).describe(
        "Which Amazon ranking chart to read when you do not paste Start URLs and leave 'Chart types' empty. 'bestsellers' = top 100 by sales; 'new-releases' = trending new products; 'movers-and-shakers' = biggest sales-rank jumps in 24 hours; 'most-wished-for' = most added to wish lists; 'gift-ideas' = mo...",
    ).optional(),
    chartTypes: z.array(
        z.enum([
            "bestsellers",
            "new-releases",
            "movers-and-shakers",
            "most-wished-for",
            "gift-ideas",
        ]),
    ).describe(
        "Optional. Pick one or more charts to read in one run, for example Best Sellers and New Releases. Each chosen chart is read for every category, browse node or department you give. Overrides 'Chart type' when filled.",
    ).optional(),
    marketplace: z.enum([
        "US",
        "UK",
        "DE",
        "FR",
        "IT",
        "ES",
        "CA",
        "JP",
        "IN",
        "AU",
        "MX",
        "BR",
        "NL",
        "SE",
        "PL",
        "TR",
        "AE",
        "SA",
        "SG",
        "EG",
        "BE",
        "IE",
        "ZA",
    ]).describe(
        "Amazon marketplace (country) used with Chart type, Categories, Browse node numbers and All departments. One of US, UK, DE, FR, IT, ES, CA, JP, IN, AU, MX, BR, NL, SE, PL, TR, AE, SA, SG, EG, BE, IE, ZA. Defaults to US. Start URLs keep their own marketplace.",
    ).optional(),
    categorySlug: z.string().describe(
        "Optional category name when using Chart type, for example 'electronics', 'books', 'kitchen' or 'toys and games'. Spaces and '&' are fine. Most names are shared across countries; where Amazon uses a different code (for example Electronics on amazon.de) it is translated for you. If a category retur...",
    ).optional(),
    categories: z.array(z.string()).describe(
        "Optional. Several category names in one run, for example electronics, books, toys and games. Each name becomes one chart per chosen chart type. Works with 'Category' too.",
    ).optional(),
    maxItemsPerCategory: z.number().int().min(1).max(100).describe(
        "Maximum number of ranked products to return per chart/category page. Amazon publishes at most 100 products per chart (two pages of 50), so values above 100 are capped at 100. Defaults to 100. Lower it (for example 20) to cut cost and runtime when you only need the very top of each list.",
    ).optional(),
    maxItemsTotal: z.number().int().min(0).max(1000000).describe(
        "Stop after this many products across all charts in the run (0 = no total limit, from 0 to 1,000,000). Use it to cap the cost of big runs. On Apify's Free plan a run returns up to 10 products.",
    ).optional(),
    trackChanges: z.boolean().describe(
        "When enabled (default), each product shows its rank in your previous run of the same chart: previousRank, rankChange (positive = climbed), changeStatus (new, up, down, same or baseline on a first run), and the run summary lists products that dropped out. History is kept in a store named amazon-be...",
    ).optional(),
    browseNodeIds: z.array(z.string()).describe(
        "Optional. Amazon browse node numbers of the categories to read, as 281407 or with the department, electronics/281407 (the number at the end of a chart link). The department form is the safest.",
    ).optional(),
    allDepartments: z.boolean().describe(
        "Read the chart of every department Amazon lists for this marketplace (about 30 to 40 departments), each up to 'Max products per chart'. Combine with 'Subcategory depth' to go deeper; 'Max subcategories' and 'Max products in total' keep the run bounded.",
    ).optional(),
    subcategoryDepth: z.number().int().min(0).max(3).describe(
        "How many levels of subcategories to follow from each chart (0 to 3). 0 = only the charts you gave; 1 = also their subcategories; 2 and 3 go deeper. Each level can add many charts, so 'Max subcategories' limits the total.",
    ).optional(),
    maxSubcategories: z.number().int().min(0).max(500).describe(
        "Most subcategory charts read in one run (0 to 500, default 50). Departments from 'All departments' do not count toward this limit.",
    ).optional(),
    includeSubcategories: z.boolean().describe(
        "Older switch, same as 'Subcategory depth' 1: also reads the subcategory charts linked in the left menu of each chart. 'Subcategory depth' wins when set.",
    ).optional(),
    language: z.string().describe(
        "Optional. Amazon's own page language, for example es_US for Spanish on amazon.com, de_DE, en_GB or fr_FR. Leave empty for the marketplace's default language. Titles and category names come back in that language.",
    ).optional(),
    includeNoteRows: z.boolean().describe(
        "When on, the dataset also gets one free row (recordType 'note') for each chart that Amazon shows empty, that has no page, or that could not be read. Note rows are never charged. Off by default so the dataset holds only products.",
    ).optional(),
    diagnosticFirstRoute: z.string().describe(
        "Internal test setting: 'none', 'plain' or 'backup'. 'plain' makes the first read of each page use a plain datacenter IP, so Amazon's robot-check recovery can be proven; 'backup' reads every page through the backup route. Leave at 'none'.",
    ).optional(),
});
