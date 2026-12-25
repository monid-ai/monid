import { z } from "zod";
import {
    educationFields,
    pageFields,
    placeFields,
    schoolFields,
} from "../../../schema/finders.ts";

/**
 * POST /v2/people/students body: the vendor mirror (openapi.json
 * `find_students`, 2026-12-22). Village takes exactly one of
 * school and school_linkedin_url; the binding states that as
 * a union, and requires `limit`.
 */
export const zFindStudentsBody = z.object({
    ...schoolFields,
    ...educationFields,
    ...placeFields,
    ...pageFields,
}).strict();
