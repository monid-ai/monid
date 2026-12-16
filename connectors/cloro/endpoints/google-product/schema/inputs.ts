import { z } from "zod";

/** cloro POST /v1/monitor/google/product request body (OpenAPI mirror). */
export const zGoogleProductBody = z.strictObject({
    productResultToken: z.string().min(1).max(512).describe(
        "The productResultToken of a product from cloro#monitor/google or " +
            "cloro#monitor/aimode, unchanged. Valid for 5 minutes after that " +
            "call. It carries the country and the language, so the request " +
            "takes nothing else.",
    ),
});
