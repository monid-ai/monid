import { defineProvider, UsageModelKind } from "@shared/core";
import { z } from "zod";

/**
 * Noise (bringnoise.com) — a public read API over podcast transcripts and
 * podcast metadata: search what was said on podcasts (machine-written,
 * speaker-labelled, timed transcripts), read shows, episodes, people,
 * topics and trends. Every endpoint is a synchronous GET on
 * `https://api.bringnoise.com/v1/...` (OpenAPI 3.1:
 * https://bringnoise.com/openapi.json, read 2026-12-18): sync GET +
 * queryParams, the akta shape. The only provider hook is the no-op
 * `auth.inject`; `docsUrl` and `categories` reach every endpoint by the
 * compiler's leaf-wise fallback.
 *
 * NO AUTH (design D1): Noise's public reads take no key and no account;
 * the spec declares no security on any of them. `auth.inject` must resolve,
 * so it is a no-op and the request egresses bare. The credential shape is
 * an empty, non-strict object: nothing is required (so no
 * MISSING_CREDENTIAL), no field reaches the public credential schema, and
 * a stray `NOISE_API_KEY` still validates and never egresses. The live
 * tests' `liveSkip("noise")` reads `NOISE_API_KEY` whatever the shape, so
 * setting it to any value opens them.
 *
 * ENVELOPE. Every answer is `{success, data, message, error}`; the payload
 * rides in `data`. The connector passes it through (there is no meter to
 * strip), except on shows/{slug} and episodes/{id} (design D3).
 *
 * ERRORS. Real HTTP statuses (verified live 2026-12-18): 400
 * (`transcripts.query_short`, `request.invalid`), 404 (`show.not_found`,
 * `episode.not_found`, `people.not_found`, `topics.not_found`,
 * `trends.not_found`), 429 (`rate_limited` from Noise's per-address
 * limiter on any read, with Retry-After; `transcripts.slow_down` from the
 * search budget on search and the speaker lookup, no Retry-After). The body is
 * `{success: false, data: null, message, error}` — Noise's own words about
 * the call, no account state (there is no account) — so it reaches the
 * caller as-is. Non-2xx is zero-billed by the engine.
 *
 * BILLING. FREE (tinyfish posture): Noise charges nothing for public reads,
 * so the model alone suffices and the quantities fns are synthesized.
 */
export default defineProvider({
    name: "noise",
    meta: {
        displayName: "Noise",
        summary: "Search podcast transcripts, topics and trends; read shows, " +
            "episodes and guests. Read-only.",
        description: "Podcast transcript search and podcast metadata: " +
            "search what was said on thousands of podcast episodes, find " +
            "who spoke, follow topics and rising trends, and read shows, " +
            "episodes, guests, full transcripts, chapters and quotes. " +
            "Transcript hits and topic and trend moments link to the " +
            "second they start on bringnoise.com; shows and episodes link " +
            "to their page. Transcripts are machine-written.",
        homepageUrl: "https://bringnoise.com",
        docsUrl: "https://bringnoise.com/docs",
        categories: ["podcasts"],
        notes: [
            "Every answer is the envelope {success, data, message, error}; " +
            "the result is in data.",
            "Transcripts are machine-written and can be wrong. When quoting, " +
            "give the cite line and the link: the link opens the episode " +
            "page and plays from that second.",
            "Errors keep Noise's words: {success: false, message, error} " +
            "with a short code, e.g. 404 show.not_found or 404 " +
            "transcripts.not_found.",
            "HTTP 429 from Noise (a per-address quota shared by every " +
            "caller of this connector) is returned as provider data. " +
            "Search and the speaker lookup share about 20 calls a minute " +
            "(transcripts.slow_down, no Retry-After); full transcripts " +
            "allow 120 a minute and other reads 3000 (rate_limited, with " +
            "Retry-After). Wait the Retry-After seconds, or a minute, then " +
            "retry.",
        ],
    },
    auth: {
        // design D1: keyless — nothing to inject, the request egresses bare
        inject: ({ data }) => data.request,
        credentials: z.object({}),
    },
    request: {
        baseUrl: "https://api.bringnoise.com",
        headers: { Accept: "application/json" },
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
