import { z } from "zod";

/** The part of `POST /api/v1/calls` a caller controls, vendor spelling. */
export const zCallBusinessBody = z.object({
    to: z.string().regex(/^\+1[2-9]\d{2}[2-9]\d{6}$/).describe(
        "The business's US or Canadian phone number in E.164 format, " +
            'e.g. "+15125551234". Personal cell phones are refused.',
    ),
    context: z.string().min(1).max(4000).describe(
        "What Kai should ask or do on the call, with every detail Kai needs: " +
            "names, dates, sizes, order numbers. Kai knows nothing beyond " +
            "this text.",
    ),
    max_duration: z.number().int().min(60).max(1800).describe(
        "The longest the call may run, in seconds. Time on hold counts.",
    ).optional(),
}).strict();
