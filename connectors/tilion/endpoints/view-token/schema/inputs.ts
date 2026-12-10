import { z } from "zod";
import { zSessionPathParams } from "../../../schema/common.ts";

export const zViewTokenPathParams = zSessionPathParams;

/** `POST /v1/session/{session_id}/view-token` takes no body. The route's
 *  watch-only switch is a QUERY parameter (?readonly=true) that a body flag
 *  never reaches, so it is not offered here. */
export const zViewTokenBody = z.object({}).strict();
