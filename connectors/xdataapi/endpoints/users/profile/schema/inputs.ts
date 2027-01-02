import { z } from "zod";
import { zHandle } from "../../../../schema/common.ts";

/** `GET /users/{handle}` path parameters. */
export const zProfilePathParams = z.object({
    handle: zHandle.describe('Handle, with or without @, e.g. "github".'),
}).strict();
