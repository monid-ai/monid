import { z } from "zod";
import { zCompanyId, zLimit } from "../../../schema/common.ts";

/** GET /companies/emails query — the vendor mirror. */
export const zCompaniesEmailsQueryParams = z.object({
    id: zCompanyId,
    type: z.enum(["general", "department"]).describe(
        "Only representative mailboxes (general) or only department " +
            "mailboxes (department). Both when omitted.",
    ).optional(),
    limit: zLimit.describe(
        "Max addresses to return, 1 to 25. Each address returned costs at " +
            "most 1 credit, so this caps the cost.",
    ),
}).strict();
