import { z } from "zod";

export const zInstagramProfileBody = z.strictObject({
    username: z.string().min(1).describe(
        "Instagram handle without @ (e.g. 'natgeo'). Supply username or url.",
    ).optional(),
    url: z.string().min(1).describe(
        "Instagram profile URL. Supply username or url.",
    ).optional(),
});
