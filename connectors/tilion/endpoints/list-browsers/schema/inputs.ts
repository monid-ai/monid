import { z } from "zod";

/** List Browsers takes no input; the empty strict object refuses stray
 *  query parameters. */
export const zListBrowsersQueryParams = z.object({}).strict();
