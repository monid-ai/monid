import { z } from "zod";
import { whereTree, zAfter, zSize } from "../../../schema/common.ts";

/** POST /v1/institutions/query body. Strict, as the vendor declares it. */
export const zMetixInstitutionsQueryBody = z.object({
    where: whereTree(
        "This dataset declares no same-record scopes.",
        "institutions",
    ),
    size: zSize,
    after: zAfter,
}).strict();
