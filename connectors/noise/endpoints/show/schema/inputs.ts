import { z } from "zod";
import { zShow } from "../../../schema/common.ts";

/** GET /v1/shows/{slug} path params — the vendor mirror
 *  (https://bringnoise.com/openapi.json, getShow, 2026-12-18). */
export const zShowPathParams = z.object({
    slug: zShow,
}).strict();
