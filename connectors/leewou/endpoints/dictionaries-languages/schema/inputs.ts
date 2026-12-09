import { z } from "zod";
import { zPlatform } from "../../../schema/common.ts";

/** Leewou `GET /v1/dictionaries/languages` query (operation
 *  `listLanguages`,
 *  https://api.leewou.com/v1/openapi.json, 2026-12-09). */
export const zLanguagesQueryParams = z.strictObject({
    platform: zPlatform,
});
