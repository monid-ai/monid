import { z } from "zod";
import { zTweetIds } from "../../../../schema/common.ts";

/** `POST /tweets/batch` body. */
export const zTweetsBatchBody = z.object({
    ids: zTweetIds.describe("Tweet ids, 1 to 100."),
}).strict();
