import { z } from "zod";

export const zRequestsGetPathParams = z.object({
    request_id: z.string().min(1),
});
