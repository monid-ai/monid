import { z } from "zod";
import { zPageUrl, zReadOptions } from "../../../schema/common.ts";

export const zMarkdownBody = z.object({
    url: zPageUrl,
    ...zReadOptions,
}).strict();
