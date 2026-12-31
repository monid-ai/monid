import { defineProvider, presets } from "@shared/core";

/**
 * FCC Filing Alerts (fccfilingalerts.com) — stored FCC regulatory filings
 * across satellite and telecom operators (AST SpaceMobile, SpaceX / Starlink,
 * Rocket Lab, Iridium, Globalstar, Viasat, EchoStar, AT&T, Verizon, T-Mobile,
 * and more). Two synchronous GET endpoints against
 * `https://fccfilingalerts.com/api/monid/v1`, authenticated with `X-API-Key`.
 *
 * Search is $0.01 per call. Reading a filing with stored document text is
 * $0.03 when stored text exists and $0 when it does not. Vendor non-2xx
 * responses settle at zero. Until an API key is configured on the host,
 * every route answers 404.
 */
export default defineProvider({
    name: "fcc-filing-alerts",
    meta: {
        displayName: "FCC Filing Alerts",
        summary:
            "Search FCC filings and read stored document text across satellite and telecom operators.",
        description:
            "Stored FCC filings across tracked satellite and telecom " +
            "companies, including AST SpaceMobile, SpaceX / Starlink, " +
            "Iridium, Globalstar, Rocket Lab, Viasat, EchoStar, AT&T, " +
            "Verizon, and T-Mobile. Search public ICFS applications, " +
            "ICFS pleadings, ECFS comments, and experimental ELS filings " +
            "by keyword, company, docket, filer, source, and date range, " +
            "then fetch a single filing with paginated stored document " +
            "text from the archive. Served strictly from stored database " +
            "and S3 archives with no live FCC scraping. A filing is not " +
            "a grant. FCC Filing Alerts is an unofficial regulatory " +
            "tracker, not affiliated with the FCC or any operator.",
        homepageUrl: "https://fccfilingalerts.com",
        docsUrl: "https://fccfilingalerts.com",
        categories: ["government-data"],
        notes: [
            "A filing is not a grant. A special temporary authorization " +
            "is not a commercial license.",
            "FCC Filing Alerts is an unofficial tracker and is not " +
            "affiliated with the FCC or any tracked operator.",
            "Vendor errors settle at zero. A filing read with no stored " +
            "document text (`hasStoredText: false`, `billable: false`) " +
            "also settles at zero.",
            "The live API is https://fccfilingalerts.com/api/monid/v1 " +
            "and answers 404 until configured.",
        ],
    },
    auth: { inject: presets.auth.header("X-API-Key") },
    request: { baseUrl: "https://fccfilingalerts.com/api/monid/v1" },
    timeouts: { requestMs: 30_000, runMs: 30_000 },
    usage: {
        credits: { default: { label: "US dollars" } },
    },
});
