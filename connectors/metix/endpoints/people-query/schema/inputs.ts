import { z } from "zod";
import { whereTree, zAfter, zSize } from "../../../schema/common.ts";

/** POST /v1/people/query body. Strict, as the vendor declares it
 *  (`additionalProperties: false`), so a misspelled key fails validation
 *  here rather than running with the vendor defaults and being billed. */
export const zMetixPeopleQueryBody = z.object({
    where: whereTree(
        "Same-record scopes (has_experience, has_education, has_language) " +
            "require every condition inside one scope to match the same " +
            "sub-record: one job that is both Director AND at Google, " +
            "rather than two different jobs.",
        "people",
    ),
    size: zSize,
    after: zAfter,
}).strict();
