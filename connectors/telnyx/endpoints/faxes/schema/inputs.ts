import { z } from "zod";

/**
 * `POST /v2/faxes` request body: the `SendFax` JSON schema from the Telnyx
 * OpenAPI spec (read 2026-12-30), narrowed where noted.
 *
 * `to` is narrowed to US states, DC and Canada in E.164: the lookahead
 * drops the other +1 countries and territories, whose per-minute rates run
 * far higher, and the 700 and 900 area codes. SIP URIs are not admitted.
 *
 * NOT MIRRORED: `connection_id` and `from`, which name the operator's fax
 * application and number and are added with the credentials;
 * `from_display_name`, which would let a caller choose the caller id name;
 * `media_name` and `contents`, which need files uploaded beforehand or
 * multipart; `webhook_url` and `client_state`, since the run polls; the
 * media storage and preview options; `t38_enabled`, `monochrome` and
 * `black_threshold`.
 */
export const zTelnyxFaxBody = z.strictObject({
    to: z.string().regex(
        /^\+1(?!242|246|264|268|284|340|345|441|473|649|658|664|670|671|684|700|721|758|767|784|787|809|829|849|868|869|876|900|939)[2-9]\d{2}[2-9]\d{6}$/,
    ).describe(
        "Fax number to send to, in E.164 format, such as `+13125550123`. " +
            "US states, DC and Canada only.",
    ),
    media_url: z.string().regex(/^https?:\/\/[^\s\/]+\S*$/).describe(
        "Public http(s) link to the document: PDF, TIFF, JPEG, PNG, DOC, " +
            "DOCX, RTF or TXT, up to 50 MB and 350 pages.",
    ),
    quality: z.enum([
        "normal",
        "high",
        "very_high",
        "ultra_light",
        "ultra_dark",
    ]).describe(
        "Fax resolution, `high` when omitted. The `ultra` settings take " +
            "longer to process: `ultra_light` suits images, `ultra_dark` " +
            "suits text.",
    ).optional(),
});

/**
 * The operator's credentials for this endpoint: the Telnyx API key plus
 * the fax application and number that faxes go out from. Every other
 * Telnyx endpoint needs the key alone.
 */
export const zTelnyxFaxCredentials = z.object({
    apiKey: z.string().min(1).describe("Telnyx API key."),
    faxConnectionId: z.string().min(1).describe(
        "Id of a Telnyx fax application with an outbound voice profile.",
    ),
    faxFrom: z.string().min(1).describe(
        "A Telnyx number assigned to that fax application, in E.164 format.",
    ),
});

/** The credential field names, for the live-test gate. */
export const TELNYX_FAX_KEYS: readonly string[] = Object.keys(
    zTelnyxFaxCredentials.shape,
);
