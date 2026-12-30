import { defineProvider, presets } from "@shared/core";

/**
 * FindSpaceMobile (findspacemobile.com) — FCC and satellite regulatory
 * data for satellite-to-phone operators (AST SpaceMobile, SpaceX, Rocket
 * Lab, Iridium, Viasat and partners). Three synchronous GETs against
 * `https://findspacemobile.com/api/monid/v1`, authenticated with a
 * Monid-injected bearer key.
 *
 * The public site currently exposes an unauthenticated MCP at `/mcp`.
 * This connector is the paid Monid surface: search is $0.01 per call,
 * a filing read is $0.03 when stored document text exists and $0 when
 * it does not, and a regulatory profile is $0.05. Vendor errors settle
 * at zero. The `/api/monid/v1` routes are being built in parallel; the
 * request and response shapes below are the contract this connector
 * bills against.
 *
 * BILLING: published prices are US dollars, so the pool is dollars
 * (the Exa posture). No response carries a vendor meter, so there is
 * no `consolidate`: the derived fold is the bill.
 */
export default defineProvider({
    name: "findspacemobile",
    meta: {
        displayName: "FindSpaceMobile",
        summary:
            "FCC and satellite regulatory data for satellite-to-phone operators.",
        description: "FCC filings, stored filing text, and satellite " +
            "regulatory profiles for satellite-to-phone operators and " +
            "their partners, including AST SpaceMobile, SpaceX, Rocket " +
            "Lab, Iridium, and Viasat. Search public ICFS and ECFS " +
            "filings, read a filing's stored document text, and pull a " +
            "system or company profile covering FCC authorizations, ITU " +
            "filings, country approvals, and spectrum holdings. A filing " +
            "is not a grant. FindSpaceMobile is an unofficial tracker, " +
            "not a regulator and not affiliated with the operators it " +
            "covers.",
        homepageUrl: "https://findspacemobile.com",
        docsUrl: "https://findspacemobile.com",
        categories: ["government-data"],
        notes: [
            "A filing is not a grant. A special temporary authorization " +
            "is not a commercial license.",
            "FindSpaceMobile is an unofficial tracker and is not " +
            "affiliated with AST SpaceMobile, SpaceX, Rocket Lab, " +
            "Iridium, Viasat, or any regulator.",
            "Vendor errors settle at zero. A filing read with no stored " +
            "document text also settles at zero.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://findspacemobile.com/api/monid/v1" },
    timeouts: { requestMs: 30_000, runMs: 30_000 },
    usage: {
        credits: { default: { label: "US dollars" } },
    },
});
