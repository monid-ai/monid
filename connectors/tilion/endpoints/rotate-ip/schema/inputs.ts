import { z } from "zod";
import { zSessionPathParams } from "../../../schema/common.ts";

export const zRotateIpPathParams = zSessionPathParams;

/**
 * `POST /v1/session/{session_id}/rotate-ip` takes NO body on main today:
 * the route ignores any body sent (verified on prod 2026-12-07 - a rotate
 * with a tier field changed nothing). The spec's exit/country/geo inputs
 * are NOT in the schema until the route reads them. The empty strict
 * object refuses a body so a caller is not misled into thinking a tier was
 * applied.
 */
export const zRotateIpBody = z.object({}).strict();
