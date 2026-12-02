import type {
    HookLogger,
    LifecycleOutcome,
    LifecycleStartData,
    LifecycleUtils,
} from "@shared/core";

/**
 * The start of every endpoint that takes a `voice_id` and reaches HeyGen
 * with it: text-to-speech, speech-to-speech and voices/get. Authored once
 * so the three docs intern ONE fnTable entry.
 *
 * WHY A GATE: one HeyGen workspace sits behind the operator's key, so the
 * key can speak with, and read, every voice any caller cloned. A clone's
 * id looks exactly like a public voice's and `GET voices/{id}` reports no
 * visibility. Clone ids also leak: HeyGen's audio URLs carry the voice id
 * in their path. So a `voice_id` passes only when the calling workspace
 * owns it as a `heygen/voice` resource, or when HeyGen's read of it shows
 * a name that is not a Monid clone's.
 *
 * HOW A MONID CLONE IS KNOWN: by its upstream NAME, which only Monid
 * writes. `voices/clone` names every voice `monid-<run id>`; v1 named
 * them after its run id, a 26-character ULID (or `monid-voice` when it
 * had none). A caller's own label never reaches HeyGen (design D5), so
 * no caller can name a voice into or out of the marker. HeyGen's public
 * voices carry display names ("Annie - Lifelike"); none of 2,654 matched
 * either shape on 2026-12-01, nor did any of the workspace's 57 clones
 * fail to.
 *
 * A READ WITHOUT A NAME IS REFUSED: the verdict rests on the name, and
 * HeyGen's contract makes it a required string (every one of the 2,654
 * public voices carried one). A 2xx read whose `name` is missing, `null`
 * or empty therefore says the shape has changed. It answers the same 404
 * as a clone, with a warning, rather than passing as public.
 *
 * WHY NOT THE PUBLIC LIST: it held 2,654 voices at 50 a page on
 * 2026-12-01, and every page counts against one per-user, per-path read
 * limit that the `voices` endpoint also spends. `GET voices/{id}` is one
 * read, and HeyGen counts ID-based paths per id.
 *
 * WHY NOT A KEYED BINDING: a `key` pre-gates ownership unconditionally,
 * which would refuse every public voice. The bindings are keyless (they
 * only unlock `utils.resources`) and the verdict is reached here.
 *
 * Ownership is asked first: an owned clone costs no extra read. Any
 * non-2xx read (HeyGen's own 404 for an id it does not have included) is
 * never a verdict: it is relayed as provider data and nothing is billed.
 * Another workspace's clone answers 404 `voice_not_found`, before the
 * request that would bill. That body is the gate's own and is not
 * byte-for-byte HeyGen's 404 for an unknown id, so a caller can tell the
 * two apart; design D3 says why that is accepted.
 *
 * AFTER THE GATE the request goes out once and its answer ends the run,
 * with one exception. Speech-to-speech is keyed, and HeyGen goes on with
 * a keyed conversion, and charges it, after the connection is lost or its
 * 150-second limit passes. So a speech-to-speech request left unanswered
 * (lost in transit, `504 gateway_timeout`, or `409 request_in_progress`
 * from this run's own earlier attempt) leaves the run `RUNNING` with
 * `stage: "submit"`, and that endpoint's poll asks again under the same
 * key (design D8). A `503 service_unavailable` does too: HeyGen answers
 * it when the service is busy or the recording did not download in time,
 * and asks for the same request after `Retry-After`. The wait is kept in
 * `state.data.waitedMs`, so the poll can tell a wait the run budget cut
 * short and not send early. Text-to-speech has no key and voices/get
 * bills nothing, so neither is ever left open.
 */
export const startWithVoiceGate = async (
    { data, utils, logger }: {
        data: LifecycleStartData;
        utils: LifecycleUtils;
        logger: HookLogger;
    },
): Promise<LifecycleOutcome> => {
    const $ = utils.json;
    // voices/get is the one GET and names the voice in its path, which
    // its schema validates; the two speech POSTs name it in the body. The
    // method decides, never "whichever is present": a stray path
    // parameter on a POST must not be the id that gets checked.
    const isRead = data.request.method === "GET";
    const voiceId = isRead
        ? $.str(data.input.pathParams ?? {}, "$.voice_id")
        : $.str(data.input.body ?? {}, "$.voice_id");
    const owned = await utils.resources.owned({
        resource: "heygen/voice",
        externalId: voiceId,
    });
    if (owned.length === 0) {
        const voice = await utils.http({
            method: "GET",
            path: "/v3/models/audio/voices/" + encodeURIComponent(voiceId),
        });
        if (voice.status < 200 || voice.status >= 300) {
            if (voice.status !== 404) {
                logger.warn("heygen voice read failed", {
                    status: voice.status,
                });
            }
            return {
                kind: "COMPLETED",
                httpStatus: voice.status,
                output: voice.body,
            };
        }
        const name = $.optionalGet(voice.body, "$.data.name");
        // HeyGen's contract makes `name` a required string. A read
        // without one cannot be told from a clone, so it is refused as
        // one instead of passing as public.
        const isNamed = typeof name === "string" && name !== "";
        if (!isNamed) {
            logger.warn("heygen voice read carried no name, refusing", {});
        }
        const isPublic = isNamed && !name.startsWith("monid-") &&
            !/^[0-9A-HJKMNP-TV-Z]{26}$/.test(name);
        if (!isPublic) {
            return {
                kind: "COMPLETED",
                httpStatus: 404,
                output: {
                    error: {
                        code: "voice_not_found",
                        message: "Voice not found.",
                    },
                },
            };
        }
        // voices/get asked for exactly this read: it is the answer
        if (isRead) {
            return {
                kind: "COMPLETED",
                httpStatus: voice.status,
                output: voice.body,
            };
        }
    }
    // speech-to-speech is the one request HeyGen deduplicates, so only it
    // sends a key.
    if (data.request.url.slice(-10) !== "/audio/sts") {
        const res = await utils.request({});
        return { kind: "COMPLETED", httpStatus: res.status, output: res.body };
    }
    const sent = await utils.request({
        headers: { "Idempotency-Key": data.run.runId + ":sts" },
    }).catch((error) => {
        // Only a call that failed in transit: it may have arrived.
        if (error?.retriable === true) return undefined;
        throw error;
    });
    if (
        sent === undefined || sent.status === 503 || sent.status === 504 ||
        (sent.status === 409 &&
            $.optionalGet(sent.body, "$.error.code") === "request_in_progress")
    ) {
        // A keyed conversion goes on after the connection is lost and
        // after HeyGen's own 150-second limit (`504 gateway_timeout`),
        // and can still be charged; a 409 `request_in_progress` is this
        // run's earlier attempt, still converting; a 503 is HeyGen asking
        // for the same request later. Ending the run here would settle
        // nothing beside it, so the run stays open and speech-to-speech's
        // poll asks again under the same key, after `Retry-After` (at
        // least a second; no longer than the 600-second run budget) or
        // 30 seconds.
        const after = Number(sent?.headers["retry-after"]);
        const waitMs = Number.isFinite(after) && after > 0
            ? Math.min(Math.max(Math.ceil(after * 1000), 1_000), 600_000)
            : 30_000;
        logger.warn("heygen speech-to-speech unanswered", {
            status: sent?.status ?? 0,
        });
        return {
            kind: "RUNNING",
            state: { stage: "submit", data: { waitedMs: waitMs } },
            pollAfterMs: waitMs,
        };
    }
    return { kind: "COMPLETED", httpStatus: sent.status, output: sent.body };
};
