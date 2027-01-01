import { z } from "zod";
import { zScopeState } from "../../../schema/common.ts";

/** Mirror of `StatuteResolveBatchRequest` (OpenAPI read 2026-12-13). */
export const zStatuteResolveBody = z.object({
    citations: z.array(z.string().min(1).max(200)).min(1).max(500).describe(
        "Bluebook citations to resolve, e.g. ['42 U.S.C. 1983', " +
            "'16 C.F.R. 444.1', 'Cal. Civ. Code 1950.5']. Duplicates are " +
            "collapsed; at most 50 distinct citations per call (500 is the " +
            "raw list ceiling, and upstream answers 422 past 50 distinct). " +
            "A pinpoint such as '42 U.S.C. 1983(b)(2)' resolves to the " +
            "parent section and is echoed back in subsection.",
    ),
    state: zScopeState.optional().describe(
        "Lowercase two-letter jurisdiction to resolve the whole batch " +
            "within, for forms several states share ('8 CCR 1206-2' is " +
            "Colorado, '22 CCR 76227' California), or 'federal'. Omit for " +
            "a batch that spans jurisdictions.",
    ),
    corpusType: z.enum([
        "CONSTITUTION",
        "FEDERAL_BILL",
        "REGULATION",
        "STATE",
        "STATE_CONSTITUTION",
        "STATE_RULES",
        "US_TREATY",
    ]).optional().describe(
        "Corpus to resolve the whole batch within: STATE (statutory " +
            "text), REGULATION (administrative codes), STATE_RULES (court " +
            "rules), CONSTITUTION / STATE_CONSTITUTION, FEDERAL_BILL " +
            "(proposed text, not law), US_TREATY.",
    ),
}).strict();
