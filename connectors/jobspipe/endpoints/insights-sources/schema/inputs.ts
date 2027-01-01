import { z } from "zod";

/** `GET /v1/insights/sources` takes no parameters. */
export const zNoQuery = z.strictObject({});
