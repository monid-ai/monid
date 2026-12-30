import { z } from "zod";
import { zActStatus, zJurisdictionState } from "../../../schema/common.ts";

/**
 * Mirror of the `/us/statutes/divisions` query string (OpenAPI read
 * 2026-12-13).
 *
 * `corpusType` here is the browsable subset, not the full search
 * vocabulary: only these eight have a hierarchy to walk. A state-scoped
 * corpus (STATE, REGULATION, STATE_RULES, STATE_CONSTITUTION) also needs
 * `state`; that pairing is said in the description rather than enforced
 * (a cross-field refine does not survive compilation), and the vendor's
 * 422 bills nothing.
 */

/** A level to open, passed back exactly as a listing returned it. */
const zLevel = (what: string) => z.string().min(1).optional().describe(what);

export const zDivisionsQueryParams = z.object({
    corpusType: z.enum([
        "USC",
        "CFR",
        "STATE",
        "REGULATION",
        "STATE_RULES",
        "CONSTITUTION",
        "STATE_CONSTITUTION",
        "FEDERAL_RULES",
    ]).describe(
        "Corpus to browse. Other corpora are flatter: search them instead.",
    ),
    state: zJurisdictionState.optional().describe(
        "Lowercase two-letter jurisdiction code, e.g. 'tx'; required for " +
            "STATE, REGULATION, STATE_RULES and STATE_CONSTITUTION.",
    ),
    titleNumber: z.union([
        z.number().int().min(1).max(9999),
        z.enum(["5a", "18a"]),
    ]).optional().describe(
        "USC or CFR title number to drill into. '5a' and '18a' are the " +
            "appendices to USC titles 5 and 18.",
    ),
    code: zLevel(
        "Code to drill into, by the identifier a listing returned: a state " +
            "code ('tx_pe'), a federal rule set ('frcp'), or a state court " +
            "rule set ('HARRIS').",
    ),
    chapter: zLevel(
        "Chapter to drill into (USC, CFR, state codes and court rules).",
    ),
    part: zLevel(
        "Part to drill into (CFR, USC, and codes divided into parts).",
    ),
    article: zLevel(
        "Article to drill into: 'Article III' or 'Amendment XIV' of a " +
            "constitution, or an article of a state code. Like every level " +
            "below, pass the identifier from the listing whose kind has " +
            "this name, and keep the levels above it.",
    ),
    title: zLevel(
        "Title inside a state code, e.g. '5' of the Texas Penal Code. " +
            "Needs code. A USC or CFR title is titleNumber.",
    ),
    subtitle: zLevel("Subtitle of a USC or CFR title, or of a state title."),
    subchapter: zLevel("Subchapter of a chapter."),
    subpart: zLevel("Subpart of a part."),
    division: zLevel("Division of a USC title or a state code."),
    subdivision: zLevel("Subdivision of a USC division."),
    act: zLevel(
        "Act inside a state code (Illinois, Pennsylvania) or inside the " +
            "appendix titles '5a' and '18a'.",
    ),
    subjectGroup: zLevel(
        "CFR subject group, by its heading or its subjectGroupId. Needs " +
            "titleNumber and part.",
    ),
    umbrella: zLevel("Department of a state regulation code (Maine)."),
    agency: zLevel("Agency of a state regulation code."),
    program: zLevel("Program of a state regulation code (Wyoming)."),
    excludeRepealed: z.boolean().optional().describe(
        "Leave out sections whose status is affirmatively dead. A section " +
            "with no recorded status is kept.",
    ),
    actStatus: zActStatus.optional().describe(
        "List only sections carrying this status, e.g. 'repealed'.",
    ),
    cursor: z.string().min(1).optional().describe(
        "Resume token from a previous response's nextCursor, at the level " +
            "that lists sections.",
    ),
}).strict();
