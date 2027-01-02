import { z } from "zod";

/** POST /api/enrichments/search_company body — the vendor mirror
 *  (https://api.skael.de/openapi.json, read 2026-12-26). Transport knobs
 *  (`async`, `wait_time`, `callback_url`, `custom_vars`) are the
 *  provider lifecycle's, not the caller's. Filter keys Skael documents as
 *  "not available" (they answer 422: `register_type`, `state`,
 *  `has_financials`, `founded_from`, `founded_to`) are left out. */
export const zSearchCompanyFilters = z.object({
    legal_form: z.string().max(64).nullable().describe(
        "Legal form: gmbh (includes UG and gGmbH), ug, ggmbh, ag, se, " +
            "kgaa, kg (includes gmbh_co_kg), gmbh_co_kg, ohg, ewiv, partg, " +
            "gbr, ev, eg, ek, stiftung. An unknown value answers 422 with " +
            "the valid values.",
    ).optional(),
    city: z.string().max(128).nullable().describe(
        "City, matched against the registered office and every " +
            "registered address city. ae/oe/ue/ss and St./Sankt are folded " +
            "('Muenchen' matches 'München'); an ambiguous name like " +
            "Frankfurt answers 422 with the candidates.",
    ).optional(),
    court: z.string().max(128).nullable().describe(
        "Register court: an XJustiz court code (e.g. D2601) or the " +
            "court's city, with or without 'Amtsgericht' or 'AG'. An " +
            "unknown or ambiguous court answers 422 with the valid values.",
    ).optional(),
    postal_code: z.union([
        z.string().regex(/^[0-9]{5}$/),
        z.number().int().min(0).max(99_999),
    ]).nullable().describe(
        "Postal code of a registered address: exactly five digits. A " +
            "number like 1067 is padded to '01067'.",
    ).optional(),
    register_status: z.string().max(32).nullable().describe(
        "Register status: active or inactive (German synonyms accepted). " +
            "Not combinable with status.",
    ).optional(),
    status: z.enum(["active", "insolvent", "deleted"]).nullable().describe(
        "Life status: active (open sheet, no ongoing insolvency), " +
            "insolvent (ongoing proceeding) or deleted (struck off). " +
            "active without insolvency also excludes companies with any " +
            "insolvency entry. Not combinable with register_status.",
    ).optional(),
    insolvency: z.enum([
        "keine",
        "laufend",
        "nicht_laufend",
        "vorlaeufige_verwaltung",
        "eroeffnung",
        "eigenverwaltung",
        "aufhebung",
        "einstellung",
        "abweisung_mangels_masse",
    ]).nullable().describe("Insolvency proceeding stage.").optional(),
    purpose: z.string().min(3).max(200).nullable().describe(
        "Full-text filter on the registered business purpose; every word " +
            "must appear.",
    ).optional(),
    role: z.string().nullable().describe(
        "Companies with a person currently holding this role: a " +
            "three-digit gds.rollenbezeichnung code or a role name " +
            "(DIRECTOR 086, BOARD_MEMBER 194, GENERAL_PARTNER 252, OWNER " +
            "274, LIMITED_PARTNER 275, PROKURIST 285), case-insensitive.",
    ).optional(),
    capital_min: z.number().int().min(0).max(1_000_000_000_000).describe(
        "Minimum registered capital, whole units of the capital's currency.",
    ).optional(),
    capital_max: z.number().int().min(0).max(1_000_000_000_000).describe(
        "Maximum registered capital, whole units of the capital's " +
            "currency; at least capital_min when both are set.",
    ).optional(),
    industry_code: z.string().max(16).nullable().describe(
        "WZ 2008 code from division to subclass (62, 62.0, 62.01 or " +
            "62.01.1, dots optional). Derived by a language model from the " +
            "registered purpose, not an official classification.",
    ).optional(),
}).strict();

export const zSearchCompanyBody = z.object({
    query: z.string().max(255).nullable().describe(
        "Search text matched against name, former names, register number, " +
            "registered office, address, purpose and people; every word " +
            "must appear. Required when no selective filter is given, then " +
            "at least three searchable characters. A trailing legal form " +
            "(AG, GmbH, e.V. ...) is applied as a legal form filter. " +
            "Deleted companies are included unless a status filter says " +
            "otherwise.",
    ).optional(),
    page: z.number().int().min(1).max(1000).describe(
        "1-indexed result page, default 1. Paging reaches the first 10,000 " +
            "matches. Not combinable with cursor.",
    ).optional(),
    cursor: z.string().max(200).nullable().describe(
        "`pagination.next_cursor` of an earlier answer with the same " +
            "query, filters and per_page; returns the page after it. Not " +
            "combinable with page.",
    ).optional(),
    per_page: z.number().int().min(1).max(100).describe(
        "Results per page, 1-100, default 25.",
    ).optional(),
    filters: zSearchCompanyFilters.describe("Strict filter object.")
        .optional(),
}).strict();
