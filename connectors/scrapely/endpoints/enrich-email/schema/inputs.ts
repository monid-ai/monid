import { z } from "zod";
import { zHandle } from "../../../schema/common.ts";

/** `POST /enrich/email` request body — the OpenAPI `EnrichEmailRequest`. */
export const zEnrichEmailBody = z.object({
    handle: zHandle,
});
