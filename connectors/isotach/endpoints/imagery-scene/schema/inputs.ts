import { z } from "zod";

export const zImageryScenePathParams = z.object({
    scene_id: z.string().min(1),
});
