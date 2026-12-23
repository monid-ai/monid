import { z } from "zod";

/** `GET /v1/regions` takes no input. */
export const zRegionsQueryParams = z.object({}).strict();
