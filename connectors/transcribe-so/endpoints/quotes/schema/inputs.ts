import { z } from "zod";
import { zMediaFields } from "../../../schema/media.ts";

/**
 * The connector input for `POST /quotes`: the media fields of
 * `#transcriptions` and nothing else. Transcribe so prices the SAME body
 * shape it transcribes (the OpenAPI `CreateTranscriptionRequest`), so the
 * caller states only the URL and `input.toRequest` derives `source` from its
 * host exactly as the transcription lifecycle does. No `max_charge_usd`
 * (a quote charges nothing) and no `formats` (there is no artifact).
 */
export const zQuotesBody = z.object({ ...zMediaFields }).strict();
