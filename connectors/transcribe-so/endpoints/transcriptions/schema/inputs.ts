import { z } from "zod";
import { zMediaFields } from "../../../schema/media.ts";

/**
 * The connector input for `POST /transcriptions` — a DELIBERATE monid shape,
 * not the vendor mirror: transcribe.so's create body is
 * `{source, url, duration_seconds?, language?, max_charge_usd?}` where
 * `source` is a type the caller must classify (`youtube` | `platform_url` |
 * `external_url`). Here the caller states only the URL and the lifecycle
 * derives `source` from its host; `formats` is connector-only and governs
 * which artifacts the run fetches after completion. Optionality only (D25);
 * defaults and the `max_charge_usd` requirement live at the binding.
 *
 * The media fields (`url`, `language`) are shared with
 * `#quotes` (`../../../schema/media.ts`). Published contract (read
 * 2026-12-14): `max_charge_usd` a positive dollar ceiling checked when the
 * job starts (design D12 covers what it does not bound upstream).
 */
export const zTranscriptionsBody = z.object({
    ...zMediaFields,
    max_charge_usd: z
        .number()
        .positive()
        .describe(
            "Ceiling on this job's charge in US dollars, checked when " +
                "the job starts: a job priced above it then is refused " +
                "with 402 max_charge_exceeded and costs nothing. The hold " +
                "is max_charge_usd rounded up to whole minutes at " +
                "$0.016667, and the run never settles above its hold. " +
                "Retail is " +
                "US$1 per audio hour, billed per started minute ($0.016667 " +
                "a minute, minimum 1 minute), so 1 hour of audio needs at " +
                "least 1.0. transcribe-so#quotes returns the exact price " +
                "for free.",
        )
        .optional(),
    formats: z
        .array(z.enum(["markdown", "srt", "vtt"]))
        .min(1)
        .max(3)
        .describe(
            "Artifacts to return. markdown (always fetched) is the " +
                "speaker-labelled, timestamped transcript with chapters; " +
                'add "srt" and/or "vtt" for subtitle files. Default ' +
                '["markdown"].',
        )
        .optional(),
}).strict();
