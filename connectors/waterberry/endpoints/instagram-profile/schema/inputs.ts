import { z } from "zod";

const zBase = z.strictObject({
    username: z.string().min(1).describe(
        "Instagram handle without @ (e.g. 'natgeo'). Supply username or url.",
    ).optional(),
    url: z.string().min(1).describe(
        "Instagram profile URL. Supply username or url.",
    ).optional(),
});

export const zInstagramProfileBody = z.union([
    zBase.required({ username: true }),
    zBase.required({ url: true }),
]);
