import { z } from "zod";
import { zBoxPathParams } from "../../../schema/common.ts";

export const zReadProgramPathParams = zBoxPathParams.extend({
    program_id: z.string().regex(/^prg_[a-f0-9]{12}$/).describe(
        "The program's id, from Start Program.",
    ),
});

export const zReadProgramQueryParams = z.strictObject({
    cursor: z.string().regex(/^[0-9]{1,15}$/).describe(
        "Go on from here: the `cursor` of the last answer. Without it, " +
            "everything that is kept.",
    ).optional(),
});
