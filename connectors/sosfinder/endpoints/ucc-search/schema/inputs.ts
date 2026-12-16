import { z } from "zod";

/**
 * SOSfinder `GET /ucc/search` query params (api.sosfinder.com/ucc/search;
 * sosfinder.com/docs/ucc-search). Defaults are the vendor's own: by=debtor,
 * debtor_type=organization, limit=25 (clamped to 1-100), include_lapsed=false.
 */
export const zSosfinderUccSearchQueryParams = z.object({
    state: z.string().min(1).describe(
        "State whose UCC filing office to search, as a two-letter code or " +
            "full name. Live states: AK, AL, AR, CO, CT, FL, ID, KY, MA, NJ, " +
            "NM, OK, RI, SC — call /ucc/states (free) for the current list " +
            "and what each state can search by.",
    ),
    value: z.string().min(1).describe(
        "What to search for: the debtor's or secured party's name, or a " +
            "UCC file number. For an individual debtor use 'Last, First " +
            "Middle' with debtor_type=individual. Examples: 'Acme LLC', " +
            "'Doe, Jane', '20192105341'.",
    ),
    by: z.enum(["debtor", "securedParty", "fileNumber"]).describe(
        "Search type: 'debtor' (default), 'securedParty' (the lender), or " +
            "'fileNumber'. Not every state supports every type — see " +
            "/ucc/states `searchBy`.",
    ).optional(),
    debtor_type: z.enum(["organization", "individual"]).describe(
        "For by=debtor: 'organization' (default) or 'individual'. Ignored " +
            "for fileNumber searches.",
    ).optional(),
    limit: z.number().int().min(1).max(100).describe(
        "Maximum number of liens (an initial financing statement plus " +
            "everything filed on it) returned with full detail. Default 25, " +
            "maximum 100. `truncated: true` in the answer means the state " +
            "had more.",
    ).optional(),
    include_lapsed: z.boolean().describe(
        "Include lapsed liens (past their lapse date and not continued). " +
            "Default false.",
    ).optional(),
}).strict();
