import { z } from "zod";

export const zImageryComparisonsGetPathParams = z.object({
    comparison_id: z.string().min(1),
});
