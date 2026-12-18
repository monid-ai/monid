import { z } from "zod";
import { zShow } from "../../../schema/common.ts";

/** GET /v1/discover/shows/{id}/similar path params — the vendor mirror
 *  (https://bringnoise.com/openapi.json, findSimilarShows, 2026-12-18). */
export const zSimilarShowsPathParams = z.object({
    id: zShow,
}).strict();
