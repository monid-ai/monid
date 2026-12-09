import { z } from "zod";

/** `GET /web-scraper/impressum` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zWebImpressumQueryParams = z.object({
    domain: z.string().min(1).max(253).regex(
        new RegExp(
            "^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}|[a-zA-Z0-9-]{61}[a-zA-Z0-9])(?:\\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}|[a-zA-Z0-9-]{61}[a-zA-Z0-9]))*$",
        ),
    ).describe("The domain to search for impressum (e.g., example.com)"),
    fields: z.string().min(1).max(1000).regex(
        new RegExp("^[a-zA-Z0-9_]+(,[a-zA-Z0-9_]+)*$"),
    ).describe(
        "Comma-separated list of field names to extract (e.g., company_name,address,email,vat_id)",
    ),
    language: z.string().min(2).max(5).regex(
        new RegExp("^[a-z]{2}(-[A-Z]{2})?$"),
    ).describe(
        "Language code for extracted values (e.g., de, en, fr). Country names and other localizable values will be returned in this language.",
    ).optional(),
}).strict();
