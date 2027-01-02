import { defineProvider, presets } from "@shared/core";

/**
 * Transcribe so (transcribe.so) — speech-to-text for public media URLs (YouTube, podcast
 * platforms, direct audio/video links) with speaker labels, timestamps,
 * chapters and subtitles. JSON-over-HTTP against
 * `https://transcribe.so/api/v1` with bearer-token auth (`presets.auth.bearer`).
 *
 * SHARED KEY. The connector runs every monid user's job under ONE
 * transcribe.so account (the vendor key monid holds), so every
 * transcription it creates belongs to that one account. NEVER add an
 * endpoint that takes a transcription id: every monid user would read
 * every other user's transcript. The id lives only in lifecycle state
 * (`externalRunId`), is never returned in the output, and the poll
 * strips it — and the dashboard deep-links that carry it — out of the
 * chapters before they ride the payload.
 *
 * TWO endpoints. `transcribe-so#quotes` is the free, synchronous pre-flight
 * (duration, billed minutes, price; its quote id is dropped from the
 * output). `transcribe-so#transcriptions` is the async run; its lifecycle
 * lives on THAT endpoint (a provider-level lifecycle would replace the
 * declarative execution of `#quotes` too — AGENT.md "Provider-level hooks
 * fall through to EVERY endpoint"):
 *   - start: `POST /transcriptions` with the FLAT wire body assembled from
 *     the validated input (`source` derived from the URL's host), under a
 *     run-stable `Idempotency-Key` so a host-side retry of the start tick
 *     cannot create a second paid job. A 409 (the same key's first request
 *     is still in flight upstream), a 429 or a 5xx on the create is THROWN
 *     (retriable — the key makes the retry converge on the ONE job); any
 *     other non-2xx is DATA (COMPLETED with the vendor's status,
 *     zero-billed): a 400 / 401 envelope reaches the caller verbatim; a
 *     402 keeps the vendor's `code` and `request_id` with a FIXED message
 *     (design D14: the vendor's text can state the shared account's
 *     balance and held amount).
 *   - poll: `GET /transcriptions/{id}/wait?timeout=25&include=chapters`
 *     — the vendor's own long-poll (25 s < requestMs 50 s). `_timed_out`
 *     or an in-flight status parks the run; `completed` reads the
 *     artifacts one at a time (transcript markdown always, SRT/VTT only
 *     when `formats` asks) and assembles the output; `failed` /
 *     `cancelled` / `quoted` settle as OUR synthesized 502 with a FIXED
 *     `{error: {code, message}}` — the vendor's internal error text is
 *     never copied (it can name the id or infrastructure).
 *   - no stop: transcribe.so exposes no cancel for a started job.
 *
 * BILLING: the pool is US dollars (pay-as-you-go retail, $1 per audio
 * hour = $0.016667 per billed minute, billed per started minute).
 * Pricing: https://transcribe.so/pricing (read 2026-12-14): pay as you go,
 * $1 per audio hour, billed per started minute (minimum 1).
 * The endpoint's `estimate` holds the caller's own `max_charge_usd`
 * ceiling expressed in minutes; `evidence` settles
 * `ceil(duration_seconds / 60)` off the completed row, CLAMPED to the held
 * minutes (design D12), and the engine's fold (minutes × the pinned rate)
 * IS the bill. The fold prices a minute at $1/60 ($0.016667) while the
 * vendor multiplies $0.0167 by the minutes, then rounds to the cent; the
 * difference is under one cent on files up to 90 minutes, about 0.2% on
 * longer ones (design D13). There is deliberately NO
 * `usage.consolidate`: the completed row does carry `charge_usd`, but the
 * vendor rounds it — the recorded happy fixture shows 0.03 for 2 billed
 * minutes against the fold's 0.033334 — and claiming it would raise
 * `usage.mismatch.derived` (monid's rate-drift alarm) for that fixture,
 * and in general whenever the vendor rounds. `charge_usd` is not returned
 * in the output either; the receipt is the fold.
 */
export default defineProvider({
    name: "transcribe-so",
    meta: {
        displayName: "Transcribe so",
        summary:
            "Transcribe any public media URL into a speaker-labelled, timestamped transcript with chapters and subtitles.",
        description: "Speech-to-text for public media URLs: YouTube, " +
            "Apple Podcasts, SoundCloud, Vimeo, Twitch VODs, Loom, and " +
            "direct mp3/mp4 links (Drive/Dropbox share links included). " +
            "Spotify links are refused for free (spotify_unsupported); use " +
            "the Apple Podcasts or YouTube link of the episode. One run " +
            "turns a URL into a markdown " +
            "transcript with speaker labels and timestamps, generated " +
            "chapters, and optional SRT/VTT subtitles; a free quote " +
            "prices the media first. Strengths: 52 languages and " +
            "dialects with auto-detection, a per-job charge ceiling you " +
            "set, checked when the job starts. Limits: asynchronous (poll " +
            "the run), no cancel once started, the source must be " +
            "publicly reachable without login, and file length and " +
            "concurrency follow the connector's Transcribe so account.",
        homepageUrl: "https://transcribe.so",
        docsUrl: "https://transcribe.so/developers/docs",
        categories: ["speech"],
        /** Caveats true of the connector as a whole (one standalone fact
         *  per entry — the additive `notes` leaf). */
        notes: [
            "Transcription is asynchronous: a 90-second clip finished in " +
            "about a minute when measured (2026-12-14). The run " +
            "polls Transcribe so's long-poll endpoint until the job is " +
            "terminal; poll the run rather than blocking on it.",
            "max_charge_usd is REQUIRED and is a ceiling checked when the " +
            "job starts: a job whose price at that moment would exceed it " +
            "is refused with 402 max_charge_exceeded and nothing is held. " +
            "It does not cap what the job can cost upstream later (see the " +
            "true-up note). The pre-run hold equals max_charge_usd in " +
            "whole minutes at $0.016667; the settle bills the real " +
            "duration in whole minutes at that rate, clamped to the hold, " +
            "so a run never settles above its hold.",
            "Pay-as-you-go retail is US$1 per audio hour, billed per " +
            "started minute ($0.016667 a minute, minimum 1); the vendor " +
            "charges $0.0167 x the minutes rounded to the cent, which " +
            "differs from this connector's settle by under one cent on " +
            "files up to 90 minutes and about 0.2% on longer ones. For " +
            "external_url " +
            "and Apple Podcasts sources the quoted duration can be shorter " +
            "than the media, and the server trues the charge up to the " +
            "real duration (within the quoted duration plus the larger of " +
            "120 s or 50%); that true-up, and a server-side re-drive of a " +
            "job that was queued at the account's concurrency cap, are not " +
            "bound by max_charge_usd upstream.",
            "Limits follow the connector's Transcribe so account, not the " +
            "caller: a new pay-as-you-go account transcribes 1 file at a " +
            "time, up to 90 minutes long; longer files and more at once " +
            "need a higher limit on that account. A longer file is " +
            "refused, a second concurrent job waits in the queue.",
            "402 insufficient_funds or spend_cap_exceeded means the " +
            "connector's own Transcribe so wallet is empty or capped, not " +
            "the caller's balance.",
            "A job that fails after it started releases its hold on the " +
            "vendor side and nothing is charged; it settles here as a 502 " +
            "with zero usage.",
            "There is no cancel: a run abandoned when runMs (6 hours) " +
            "expires leaves the job running upstream, and it stays charged.",
            "Output size: the markdown transcript is always returned and " +
            "already carries chapters; srt and vtt are fetched only when " +
            "formats asks for them. A long recording's markdown runs to " +
            "hundreds of KB.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://transcribe.so/api/v1" },
    // 50 s per HTTP call: the create's and the quote's preview step ends
    // within 45 s upstream (else a 503 with the key released), and the
    // /wait long-poll holds 25 s. 6 h per run (a multi-hour recording plus
    // queueing), 2 s between ticks — the server does the waiting, so the
    // cadence only bridges consecutive long-polls.
    timeouts: { requestMs: 50_000, runMs: 6 * 60 * 60_000, pollMs: 2_000 },
    usage: {
        /** THE credit system (design D26): transcribe.so prices in dollars
         *  (pay-as-you-go retail, $1 per audio hour), so the pool IS
         *  dollars. No `usage.consolidate` (design D6 of this change): the
         *  vendor rounds `charge_usd` (0.03 recorded for 2 minutes vs the
         *  fold's 0.033334), so claiming it would raise the mismatch alarm;
         *  the derived fold is the bill.
         *  model / estimate / evidence live on the endpoint: the rate card
         *  is the endpoint's and the estimate reads its typed body. */
        credits: {
            default: {
                label: "US dollars",
                description:
                    "Transcribe so retail price, pay as you go (US$1 per audio hour, billed per started minute).",
            },
        },
    },
});
