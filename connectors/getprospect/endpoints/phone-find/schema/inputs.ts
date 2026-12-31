import { z } from "zod";
import { zPersonLookupData } from "../../../schema/person-lookup.ts";

/** POST /phone/find body (api.getprospect.com/openapi.json, 2026-12-31). */
export const zPhoneFindBody = z.object({ data: zPersonLookupData }).strict();
