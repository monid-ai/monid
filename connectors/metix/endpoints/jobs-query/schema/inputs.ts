import { z } from "zod";
import { whereTree, zAfter, zSize } from "../../../schema/common.ts";

/** POST /v1/jobs/query body. Strict, as the vendor declares it
 *  (`additionalProperties: false`), so a misspelled key fails validation
 *  here rather than running with the vendor defaults and being billed. */
export const zMetixJobsQueryBody = z.object({
    where: whereTree("This dataset declares no same-record scopes.", "jobs"),
    size: zSize,
    after: zAfter,
}).strict();
