import { z } from "zod";
import { zPostingUrl } from "../../../schema/common.ts";

/** JobsPipe `GET /v1/apply/form` query (the vendor's OpenAPI of
 *  2026-12-20). */
export const zJobsPipeFormQuery = z.strictObject({ url: zPostingUrl });
