import { z } from "zod";

/**
 * The media fields BOTH endpoints take (`#transcriptions` and `#quotes`):
 * Transcribe so prices and transcribes the same body shape (the OpenAPI
 * `CreateTranscriptionRequest`, which `POST /quotes` reuses), and the
 * connector input is the same deliberate monid shape on both: the caller
 * states only the URL and `source` is derived from its host.
 *
 * Published contract (read 2026-12-14): `url` http(s), max 2048 chars,
 * public and reachable without login; `language` BCP-47 or "auto".
 * The vendor's optional `duration_seconds` is deliberately NOT exposed
 * (design D12): the server then probes the real duration, so the charge
 * checked against `max_charge_usd` at start is computed from the media
 * itself rather than from a caller's guess.
 */
export const zMediaFields = {
    url: z
        .string()
        .min(1)
        .max(2048)
        .regex(/^https?:\/\/\S+$/)
        .describe(
            "Public media URL to transcribe: a YouTube video, an Apple " +
                "Podcasts episode, a SoundCloud track, a Vimeo, Twitch VOD " +
                "or Loom link, or a direct mp3/mp4/m4a URL (Google Drive / " +
                "Dropbox share links work). Spotify links are refused for " +
                "free (spotify_unsupported): use the Apple Podcasts or " +
                "YouTube link. http(s) only, max 2048 characters, must be " +
                "reachable without login.",
        ),
    language: z
        .string()
        .min(2)
        .max(35)
        .describe(
            'Spoken language as a BCP-47 tag ("en", "ko", "pt-BR") or ' +
                '"auto" to detect it (52 languages and dialects are ' +
                'supported). Default "auto".',
        )
        .optional(),
};
