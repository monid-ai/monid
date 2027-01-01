import { z } from "zod";
import { cursor, handle } from "../../../schema/inputs.ts";
export const query = z.strictObject({
    handle: handle,
    continuationToken: cursor,
});
