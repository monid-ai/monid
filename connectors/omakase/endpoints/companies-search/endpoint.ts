import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zCompaniesSearchQueryParams } from "./schema/inputs.ts";

/** GET /companies/search — companies in Japan by name, place, and industry. */
export default defineEndpoint({
    meta: {
        displayName: "Search Japanese Companies",
        summary: "Find companies in Japan by name, prefecture, or industry.",
        description: "Search companies in Japan by name, prefecture, and " +
            "industry. Each result carries only an id, the company name, " +
            "the prefecture code, and the industry code; next_cursor is " +
            "null on the last page. Free. It returns no profile and no " +
            "contact details: pass an id to /companies/enrich for the " +
            "profile, or to /companies/emails for shared mailboxes.",
        notes: [
            "q matches the whole company name: part of a name returns " +
            "nothing. The legal form (株式会社), full-width or half-width " +
            "letters, and old or new kanji forms make no difference. If " +
            "you know only part of a name, search by prefecture and " +
            "industry instead.",
            "To get the next page, send cursor together with the same q, " +
            "prefecture, and industry as the first request. cursor alone " +
            "is refused, and different values answer 400 invalid_request.",
        ],
    },
    request: { method: "GET", path: "/companies/search" },
    input: {
        schema: {
            queryParams: z.union([
                zCompaniesSearchQueryParams.required({ q: true }),
                zCompaniesSearchQueryParams.required({ prefecture: true }),
                zCompaniesSearchQueryParams.required({ industry: true }),
            ]).describe("Provide at least one of q, prefecture, or industry."),
        },
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
