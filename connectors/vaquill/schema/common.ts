import { z } from "zod";

/**
 * Fragments shared by two or more vaquill endpoints. Single-endpoint shapes
 * (search's `source`/`fields` vocabularies, the narrower `corpusType`
 * vocabularies that `divisions` and `resolve` accept) stay in their own
 * endpoint folder.
 *
 * Every value here is the published one from
 * https://api.vaquill.ai/external/openapi.json (read 2026-12-23); Vaquill
 * answers anything outside them with a 422, which bills nothing.
 */

/**
 * The section identifier, and the path parameter seven endpoints take.
 *
 * It is not an opaque id: it encodes the citation's hierarchy, so
 * `USC_T42_C21_S1983` reads as Title 42, Chapter 21, Section 1983. A
 * citation in its place is looked up first, at 1 credit on top of the
 * endpoint's own price (`ACT_ID_SHAPE` below tells the two apart).
 */
export const zActIdPathParams = z.object({
    act_id: z.string().min(3).max(200).describe(
        "Section identifier, e.g. 'USC_T42_C21_S1983'. Take it from a " +
            "search, resolve, or divisions result: a hand-assembled id " +
            "usually answers 404 because the chapter segment is not " +
            "derivable from a citation. A citation such as '42 USC 1983' " +
            "also works and adds 1 credit; one containing '/' does not, so " +
            "send it to the citation resolver.",
    ),
}).strict();

/**
 * The shape of every `actId` Vaquill returns: no spaces, at least one `_`.
 * An `act_id` (or a `sections` id) that does NOT match it is a citation,
 * and Vaquill bills the lookup on its own ledger line. The hooks cannot
 * import this (they compile closed-term), so each one repeats the literal;
 * provider.test.ts checks the copies against it.
 */
export const ACT_ID_SHAPE = /^[A-Za-z0-9][A-Za-z0-9.-]*_[A-Za-z0-9._-]+$/;

/** One value or a non-empty list: how every POST filter takes a value. */
export const oneOrMany = <T extends z.ZodType>(item: T) =>
    z.union([item, z.array(item).min(1)]);

/** Every `corpusType` token. `divisions` and `resolve` take narrower
 *  vocabularies of their own, declared in their own folders. */
export const zCorpusType = z.enum([
    "USC",
    "CFR",
    "STATE",
    "CONSTITUTION",
    "FEDERAL_RULES",
    "STATE_CONSTITUTION",
    "STATE_RULES",
    "EXECUTIVE_ACTION",
    "REGULATION",
    "FEDERAL_REGISTER",
    "FEDERAL_REGISTER_NOTICE",
    "AGENCY_GUIDANCE",
    "SENTENCING_GUIDELINES",
    "US_TAX_TREATY",
    "STATE_AGENCY_GUIDANCE",
    "STATE_AG_OPINION",
    "SESSION_LAW",
    "STATUTE_COMPILATION",
    "AGENCY_ADJUDICATION",
    "CFR_ANNUAL",
    "USC_ANNUAL",
    "FEDERAL_LOCAL_RULES",
    "US_TREATY",
    "STATE_REGISTER",
    "FEDERAL_BILL",
    "FEDERAL_RULES_ANNUAL",
    "FEDERAL_RULES_PROPOSED",
    "JURY_INSTRUCTION",
    "ETHICS_OPINION",
    "STATE_EXECUTIVE_ORDER",
    "MUNICIPAL_CODE",
    "STATE_ETHICS_DISCIPLINE",
    "STATE_PUC_ORDER",
    "STATE_LICENSING_ACTION",
    "MILITARY_JUSTICE",
    "COURT_FORM",
    "UNIFORM_ACT",
    "TRIBAL_CODE",
    "JUDGE_PROCEDURES",
]);

/**
 * Jurisdiction as a SCOPE: `federal` plus the 56 two-letter codes (50
 * states, DC, and the territories as, gu, mp, pr, vi). `federal` is how
 * `search` and `count` say "the federal corpora" rather than naming a state.
 */
export const zScopeState = z.enum([
    "federal",
    "al",
    "ak",
    "az",
    "ar",
    "ca",
    "co",
    "ct",
    "de",
    "dc",
    "fl",
    "ga",
    "hi",
    "id",
    "il",
    "in",
    "ia",
    "ks",
    "ky",
    "la",
    "me",
    "md",
    "ma",
    "mi",
    "mn",
    "ms",
    "mo",
    "mt",
    "ne",
    "nv",
    "nh",
    "nj",
    "nm",
    "ny",
    "nc",
    "nd",
    "oh",
    "ok",
    "or",
    "pa",
    "pr",
    "ri",
    "sc",
    "sd",
    "tn",
    "tx",
    "ut",
    "vt",
    "va",
    "wa",
    "wv",
    "wi",
    "wy",
    "as",
    "gu",
    "mp",
    "vi",
]);

/**
 * Jurisdiction as a PLACE: the same list without `federal`. `divisions` and
 * the case-law filters take this one.
 */
export const zJurisdictionState = z.enum([
    "al",
    "ak",
    "az",
    "ar",
    "ca",
    "co",
    "ct",
    "de",
    "dc",
    "fl",
    "ga",
    "hi",
    "id",
    "il",
    "in",
    "ia",
    "ks",
    "ky",
    "la",
    "me",
    "md",
    "ma",
    "mi",
    "mn",
    "ms",
    "mo",
    "mt",
    "ne",
    "nv",
    "nh",
    "nj",
    "nm",
    "ny",
    "nc",
    "nd",
    "oh",
    "ok",
    "or",
    "pa",
    "pr",
    "ri",
    "sc",
    "sd",
    "tn",
    "tx",
    "ut",
    "vt",
    "va",
    "wa",
    "wv",
    "wi",
    "wy",
    "as",
    "gu",
    "mp",
    "vi",
]);

/**
 * A section's own recorded status. `in_force` is the live law; everything
 * else is some flavour of dead, moved or not yet operative.
 *
 * Note what is NOT in this list: "no status at all". A section carrying no
 * recorded status is not evidence of repeal, which is why `excludeRepealed`
 * keeps it and only drops the affirmatively dead.
 */
export const zActStatus = z.enum([
    "abolished",
    "deleted",
    "expired",
    "in_force",
    "inactive",
    "non_precedential",
    "not_applicable",
    "not_funded",
    "not_yet_effective",
    "omitted",
    "proposed",
    "recodified",
    "recompiled",
    "rejected",
    "relocated",
    "removed",
    "renumbered",
    "repealed",
    "rescinded",
    "reserved",
    "revoked",
    "superseded",
    "terminated",
    "transferred",
    "unconstitutional",
    "vacant",
    "vacated",
    "vetoed",
    "withdrawn",
]);

/**
 * The scope filters `search` and `count` share.
 *
 * Two pairings answer 422 upstream and are said here rather than enforced:
 * `chapter` / `part` need `titleNumber` or `code`, and `titleNumber` needs
 * corpusType USC or CFR. A cross-field refine does not survive compilation
 * to JSON Schema, and the vendor's 422 bills nothing.
 */
export const scopeFields = {
    corpusType: oneOrMany(zCorpusType).optional().describe(
        "Restrict to one corpus or a list, e.g. 'CFR' or ['USC','CFR']. " +
            "Omit to cover every corpus. The coverage endpoint lists what " +
            "each jurisdiction holds.",
    ),
    state: oneOrMany(zScopeState).optional().describe(
        "Lowercase two-letter jurisdiction code (50 states, 'dc', and the " +
            "territories 'as', 'gu', 'mp', 'pr', 'vi'), or 'federal' for " +
            "USC / CFR / Constitution / federal rules. A list covers " +
            "several at once.",
    ),
    code: oneOrMany(z.string().min(1)).optional().describe(
        "State statutory code identifier, e.g. 'tx_pe' (Texas Penal " +
            "Code), the identifier divisions returns for corpusType=STATE. " +
            "The only way to scope below a whole jurisdiction.",
    ),
    article: oneOrMany(z.string().min(1)).optional().describe(
        "Article label exactly as divisions lists it: 'Amendment XIV' " +
            "with corpusType CONSTITUTION or STATE_CONSTITUTION (the latter " +
            "also needs state), or '2-A' with STATE or REGULATION and a " +
            "code.",
    ),
    titleNumber: z.number().int().min(1).optional().describe(
        "USC or CFR title number, e.g. 17 (SEC) or 42 (civil rights). " +
            "Needs corpusType USC or CFR. State titles are not numeric: " +
            "use code.",
    ),
    chapter: oneOrMany(z.string().min(1)).optional().describe(
        "Chapter within a title or code, e.g. '21'. Must be paired with " +
            "titleNumber or code, or upstream answers 422.",
    ),
    part: oneOrMany(z.string().min(1)).optional().describe(
        "Part within a title or code, e.g. '240' (17 C.F.R. Part 240). " +
            "Must be paired with titleNumber or code, or upstream answers " +
            "422.",
    ),
    actStatus: oneOrMany(zActStatus).optional().describe(
        "Keep only sections carrying these publisher statuses, e.g. " +
            "'repealed'. Contradicts excludeRepealed when it names a dead " +
            "status (upstream 422).",
    ),
    excludeRepealed: z.boolean().optional().describe(
        "Drop sections whose status is affirmatively dead (repealed, " +
            "renumbered, superseded, ...). A section with no recorded " +
            "status is kept; read goodLawStatus on each result.",
    ),
};
