import { defineProvider, presets } from "@shared/core";

/**
 * AEGIS Events (int-tech.solutions) — a database of risk events extracted
 * from open news sources, mainly Turkey and Europe: crime, environmental and
 * natural hazards, armed conflict and military threats, logistics and
 * infrastructure disruptions, and mass and social events such as protests and
 * strikes. Each event is one English sentence (where, who, what) with its
 * date, category, location and sources.
 *
 * The REST surface is `/public/v1`, the same one the AEGIS MCP server sits on.
 * Errors are JSON `{error: {type, message}}` with the argument to change named
 * in the message; non-2xx settles at zero usage.
 *
 * Billing: AEGIS plans sell a monthly band of REQUESTS. Search, get and stats
 * each draw one request whatever the page size; the category tree and the
 * coverage summary are free. No response carries a receipt, so there is no
 * `consolidate`.
 */
export default defineProvider({
    name: "aegis",
    meta: {
        displayName: "AEGIS Events",
        summary:
            "Risk events from open news: crime, conflict, hazards, disruptions, protests and strikes.",
        description: "Structured risk events extracted from open news " +
            "sources, mainly Turkey and Europe: crime, environmental and " +
            "natural hazards, armed conflict and military threats, logistics " +
            "and infrastructure disruptions, and mass and social events such " +
            "as protests and strikes. Every event is one English sentence " +
            "saying where, who and what, with its UTC date, a three-level " +
            "category (main, event, sub), country codes, address, " +
            "coordinates when known, an importance score and its source " +
            "URLs. Search by meaning, by literal names, or by filters " +
            "(countries, place name, radius around a point, date range, " +
            "categories, source domains, minimum importance or sources), " +
            "and count events by day, week, month, category or country. " +
            "Suited for travel and site security, supply-chain and logistics " +
            "risk, insurance, and situational awareness. Cybersecurity is " +
            "not covered.",
        homepageUrl: "https://int-tech.solutions/mcp",
        docsUrl: "https://console.int-tech.solutions/docs",
        categories: ["risk-events"],
        notes: [
            "Coverage is densest in Turkey and Europe; check /coverage for " +
            "the countries and dates available before filtering elsewhere.",
            "Dates are UTC days (YYYY-MM-DD). With no dates the last 30 " +
            "days are searched.",
            "A missing, invalid or revoked API key answers 404 not_found " +
            "rather than 401: the REST API is not visible without a valid key.",
        ],
    },
    auth: {
        // credentials omitted → default { apiKey } — an `aegis_live_…` key
        // from console.int-tech.solutions
        inject: presets.auth.bearer(),
    },
    request: {
        baseUrl:
            "https://aegis-backend-fxhtgxfvesadg7d4.northeurope-01.azurewebsites.net/public/v1",
        headers: { Accept: "application/json" },
    },
    // meaning search rewrites non-English or short queries first (an LLM
    // call), which can take several seconds
    timeouts: { requestMs: 45_000, runMs: 45_000 },
    usage: {
        credits: { default: { label: "AEGIS requests" } },
    },
});
