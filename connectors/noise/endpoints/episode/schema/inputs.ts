import { z } from "zod";
import { zEpisodeId } from "../../../schema/common.ts";

/** GET /v1/episodes/{id} path params — the vendor mirror
 *  (https://bringnoise.com/openapi.json, getEpisode, 2026-12-18). */
export const zEpisodePathParams = z.object({
    id: zEpisodeId,
}).strict();
