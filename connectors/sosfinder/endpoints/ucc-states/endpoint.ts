import { defineEndpoint, UsageModelKind } from "@shared/core";

/**
 * SOSfinder UCC coverage — `GET https://api.sosfinder.com/ucc/states`.
 * Free: the path is exempt from SOSfinder's key middleware entirely.
 */
export default defineEndpoint({
    meta: {
        displayName: "SOSfinder UCC Coverage",
        summary: "List the states SOSfinder's UCC lien search covers — free.",
        description: "Free list of the states /ucc/search covers, with " +
            "what each can search by (`searchBy`: debtor, securedParty, " +
            "fileNumber), which debtor types it accepts (`debtorTypes`), " +
            "whether filing images are available (`documents`), and the " +
            "state source it reads (`source`: name, url, and kind — live " +
            "site or open data). Call it before /ucc/search to pick a " +
            "supported state and search type; entity search (/search) " +
            "covers every state and needs no such check.",
        docsUrl: "https://sosfinder.com/docs/ucc-search",
    },
    request: { method: "GET", path: "/ucc/states" },
    timeouts: { requestMs: 15_000, runMs: 20_000 },
    usage: { model: { kind: UsageModelKind.FREE } },
});
