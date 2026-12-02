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
    const res = await utils.request(
        data.request.url.slice(-10) === "/audio/sts"
            ? { headers: { "Idempotency-Key": data.run.runId + ":sts" } }
            : {},
    );
    return { kind: "COMPLETED", httpStatus: res.status, output: res.body };
};
