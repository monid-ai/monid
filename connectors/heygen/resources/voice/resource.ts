import { z } from "zod";
import { defineResource, resourceUsage } from "@shared/core";

/**
 * heygen/voice — an instant voice cloned from the caller's recording,
 * ported from monid-services `adaptors/heygen/resources/voice.ts`.
 *
 * It exists so that ownership can be asked: the clone lives in the one
 * HeyGen workspace behind the operator's key, and `schema/voice-gate.ts`
 * lets a clone's `voice_id` through only for the workspace that owns it
 * here.
 *
 * FREE TO HOLD: HeyGen charges nothing to create or keep an instant
 * voice, so the card is the $0 line on a monthly clock.
 *
 * `data.name` is the caller's label. HeyGen never sees it: the upstream
 * voice is named `monid-<run id>`, the mark by which the gate knows a
 * clone from a public voice.
 */
export default defineResource({
    slug: "voice",
    meta: {
        displayName: "Cloned Voice",
        summary: "A HeyGen instant voice cloned from your recording.",
        description: "A private HeyGen instant voice cloned from one " +
            "recording. Only the workspace that cloned it can speak with " +
            "it or read it, by its voice_id. Free to create and to keep; " +
            "delete it any time.",
        docsUrl:
            "https://developers.heygen.com/docs/voices/heygen-voice-instant-clone",
    },
    data: z.strictObject({
        name: z.string().min(1).max(100),
    }),
    usage: resourceUsage.free(),
    lifecycle: {
        /**
         * `GET voices/{id}`: 404 means deleted upstream, `FAILED` means
         * HeyGen refused the recording and the voice can never speak.
         * Any other non-2xx throws (retriable): a flaky read is not a
         * verdict, and an inactive verdict releases the resource.
         */
        verify: async ({ data, utils }) => {
            const res = await utils.http({
                method: "GET",
                path: "/v3/models/audio/voices/" + data.resource.externalId,
            });
            if (res.status === 404) {
                return { active: false, inactiveReason: "http_404" };
            }
            if (res.status < 200 || res.status >= 300) {
                throw new Error(
                    "heygen voice verify failed with HTTP " + res.status,
                );
            }
            return utils.json.optionalGet(res.body, "$.data.status") ===
                    "FAILED"
                ? { active: false, inactiveReason: "voice_failed" }
                : { active: true };
        },
        /**
         * `DELETE voices/{id}`, idempotent upstream: a repeat answers 200
         * again. 404 and 410 also conclude; anything else throws so the
         * release is retried.
         */
        release: async ({ data, utils }) => {
            const res = await utils.http({
                method: "DELETE",
                path: "/v3/models/audio/voices/" + data.resource.externalId,
            });
            if (
                !(res.status >= 200 && res.status < 300) &&
                res.status !== 404 && res.status !== 410
            ) {
                throw new Error(
                    "heygen voice delete failed with HTTP " + res.status,
                );
            }
            return { released: true };
        },
    },
});
