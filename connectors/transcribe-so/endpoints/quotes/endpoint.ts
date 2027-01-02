import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zQuotesBody } from "./schema/inputs.ts";

/** POST /quotes — Price Media URL (free pre-flight) */
export default defineEndpoint({
    meta: {
        displayName: "Price Media URL",
        summary:
            "Free pre-flight for a transcription: the media's duration, billed minutes and price, with nothing charged.",
        description: "Price a public media URL before transcribing it, for " +
            "free. Returns the probed `duration_seconds`, the " +
            "`billed_minutes` (per started minute, minimum 1), `retail_usd` " +
            "for this media, the per-minute and per-hour rates, the " +
            "`title`, and the requested and detected `language`. Use it to " +
            "choose `max_charge_usd` for transcribe-so#transcriptions, or " +
            "to tell a user what a recording will cost before running it. " +
            "Unavailable or gated media is refused here with a 400 whose " +
            "reason matches the one the transcription would get (the code " +
            "can differ: invalid_request here, for example " +
            "video_unavailable on the create), so nothing is spent " +
            "finding out.",
        categories: ["speech"],
        docsUrl: "https://transcribe.so/developers/docs",
        notes: [
            "`retail_usd` is the price on the connector's Transcribe so " +
            "account. transcribe-so#transcriptions settles billed_minutes x " +
            "$0.016667; pass at least the larger of the two as its " +
            "max_charge_usd.",
            "A quote reads the source (YouTube metadata or a probe of the " +
            "file), so it takes a few seconds and can answer 503 with a " +
            "`retry_after` when the source is busy. Nothing is created that " +
            "a caller can act on: the vendor's quote id is not returned.",
        ],
    },
    request: { method: "POST", path: "/quotes" },
    input: {
        schema: {
            body: zQuotesBody.extend({
                language: zQuotesBody.shape.language.unwrap().default("auto"),
            }),
        },
        /** The wire body is the vendor's `CreateTranscriptionRequest`: the
         *  same host classification the transcription lifecycle runs (a
         *  closed term cannot import it, so it is spelled out again; no
         *  `URL` global — string ops). */
        toRequest: ({ data, utils }) => {
            const $ = utils.json;
            const input = data.input.body ?? null;
            const url = $.str(input, "$.url");
            const host = url.toLowerCase()
                .replace(/^[a-z][a-z0-9+.-]*:\/\//, "")
                .split("/")[0].split("?")[0].split("#")[0]
                .split("@").reverse()[0]
                .split(":")[0].replace(/^www\./, "");
            const isYoutube = ["youtube.com", "youtu.be"].some((d) =>
                host === d || host.endsWith("." + d)
            );
            const isPlatform = [
                "podcasts.apple.com",
                "open.spotify.com",
                "soundcloud.com",
                "vimeo.com",
                "twitch.tv",
                "loom.com",
            ].some((d) => host === d || host.endsWith("." + d));
            const source = isYoutube
                ? "youtube"
                : isPlatform
                ? "platform_url"
                : "external_url";
            return {
                ...data.input,
                body: {
                    source,
                    url,
                    language: $.optionalStr(input, "$.language") ?? "auto",
                },
            };
        },
    },
    output: {
        /** The price facts only. Dropped: `transcription_id` (the shared
         *  key rule in provider.ts: no Transcribe so id ever reaches a
         *  caller), `expires_at` (it dates that id), `subscription_tier`
         *  (the connector account's plan, not the caller's), the
         *  deprecated `addons` and `warnings`, and `pipeline_code` (one
         *  pipeline). The allowlist ALWAYS applies: an unexpected 2xx
         *  shape yields only the listed fields it has, never a
         *  passthrough. */
        fromResponse: ({ data, utils }) => {
            return utils.json.pick(data.output, [
                "$.duration_seconds",
                "$.billed_minutes",
                "$.retail_usd",
                "$.retail_usd_per_min",
                "$.retail_usd_per_hour",
                "$.title",
                "$.language",
                "$.detected_language",
            ]);
        },
    },
    /** FREE: a quote is never charged (it prices and stores nothing a
     *  caller can start). */
    usage: { model: { kind: UsageModelKind.FREE } },
});
