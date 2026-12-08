import { z } from "zod";
import { zTwitterBy } from "../../../schema/common.ts";

export { zTwitterHandlePathParams } from "../../../schema/common.ts";

/** `GET /v1/twitter/profiles/{handle}` query parameters. */
export const zTwitterProfileQueryParams = z.object({
    by: zTwitterBy.optional(),
}).strict();
