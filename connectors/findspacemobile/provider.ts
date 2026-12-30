import { defineProvider, presets } from "@shared/core";

/**
 * FindSpaceMobile (findspacemobile.com) — FCC and satellite regulatory
 * data for satellite-to-phone operators (AST SpaceMobile, SpaceX, Rocket
 * Lab, Iridium, Viasat and partners). Five synchronous GETs against
 * `https://findspacemobile.com/api/monid/v1`, authenticated with
 * `X-API-Key`. The live API also accepts `Authorization: Bearer`.
 *
 * Search is $0.01 per call, a filing read is $0.03 when stored document
 * text exists and $0 when it does not, a regulatory profile is $0.05,
 * satellite positions are $0.02 when the page is billable, and the
 * spectrum map is $0.03 when the page is billable. Empty satellite and
 * spectrum pages, and vendor errors, settle at zero. Until Monid's key
 * is configured on the host, every route answers 404.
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
        description: "FCC filings, stored filing text, satellite " +
            "regulatory profiles, current AST SpaceMobile positions, and " +
            "spectrum holdings for satellite-to-phone operators and " +
            "their partners, including AST SpaceMobile, SpaceX, Rocket " +
            "Lab, Iridium, and Viasat. Search public ICFS, ECFS, and " +
            "experimental-licence filings, read a filing's stored " +
            "document text, pull a company or system profile covering " +
            "FCC filings, ITU filings, country approvals, and spectrum " +
            "holdings, list current AST satellite positions, and read " +
            "the published spectrum map. A filing is not a grant. " +
            "FindSpaceMobile is an unofficial tracker, not a regulator " +
            "and not affiliated with the operators it covers.",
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
            "document text also settles at zero. Satellite positions and " +
            "the spectrum map settle at zero when billable is false or " +
            "resultCount is 0.",
            "The live API is https://findspacemobile.com/api/monid/v1 " +
            "and answers 404 until Monid's key is configured.",
        ],
    },
    auth: { inject: presets.auth.header("X-API-Key") },
    request: { baseUrl: "https://findspacemobile.com/api/monid/v1" },
    timeouts: { requestMs: 30_000, runMs: 30_000 },
    usage: {
        credits: { default: { label: "US dollars" } },
    },
});
