import { z } from "zod";
import { cacheAge, handle } from "../../../schema/inputs.ts";
export const query = z.strictObject({
    username: handle,
    cache_max_age: cacheAge,
});
