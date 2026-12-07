import { z } from "zod";
import { zNoQuery } from "../../../schema/common.ts";

/** GET /v1/content-trends/{id}, mirrored from the vendor OpenAPI. */
export const zContentTrendPathParams = z.object({
    id: z.string().regex(/^[1-9]\d*$/).describe(
        "The trend's numeric `id` from virlo#v1/content-trends, e.g. `26`.",
    ),
}).strict();

export { zNoQuery };
