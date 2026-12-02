import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { OwnedResource, RunInput } from "@shared/core";
import {
    assertInputAccepted,
    loadEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { MAX_SOURCE_SECONDS } from "./schema/inputs.ts";

/**
 * Speech-to-speech: the per-second card and the 300-second promise. The
 * voice gate's cases are in provider.test.ts. No live test: it needs a
 * caller-supplied public recording.
 */

const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "heygen#speech-to-speech";
const CLONE = "c10e0000000000000000000000000001";
const OWNED: OwnedResource[] = [{
    resource: "heygen/voice",
    externalId: CLONE,
    data: { name: "Brand narrator (English)" },
}];
const BODY = {
    voice_id: CLONE,
    audio: { type: "url", url: "https://cdn.example.com/take.wav" },
};

const convert = async (
    body: RunInput["body"],
    fixture: string,
    resources: OwnedResource[] = OWNED,
) => await runEndpoint({
    unit: await testSealedUnit(ID),
    input: { body },
    mode: "replay",
    fixture: await loadFixture(`${FIXTURES}${fixture}.json`),
    resources,
});

/** The pure estimate. A doc with a resource binding loads only with an
 *  ownership window, which `loadEndpoint` wires and `estimateEndpoint`
 *  does not. */
const promise = async (body: RunInput["body"]) =>
    (await loadEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
    })).estimate({ body });

const rejects = async (body: RunInput["body"]) =>
    await assertRejects(
        async () => await promise(body),
        Error,
        "INVALID_INPUT",
        JSON.stringify(body),
    );

Deno.test("heygen#sts: bills the converted seconds, rounded up, never by the minute", async () => {
    const result = await convert(BODY, "synthetic-speech-ok");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // 40.98 seconds -> 41 x $0.002 = $0.082, not a whole $0.12 minute
    assertEquals(result.usage, {
        credits: { default: 0.082 },
        evidence: { "SECOND": 41 },
    });
    assertEquals(result.output, {
        audio_url: "https://files.example.com/synthetic/speech.wav",
        duration: 40.98396825396826,
    });
});

Deno.test("heygen#sts: the estimate is HeyGen's cap on the recording", async () => {
    const promised = await promise(BODY);
    // the fn states the cap as a literal; it moves with the constant
    assertEquals(promised.evidence, { "SECOND": MAX_SOURCE_SECONDS });
    assertEquals(promised.credits, { default: 0.6 });
});

Deno.test("heygen#sts: a 200 with no readable duration bills zero", async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { body: BODY },
        mode: "replay",
        resources: OWNED,
        fixture: {
            name: "no-duration",
            description:
                "a 200 whose duration is null: the basis is unreadable, " +
                "so nothing is billed",
            calls: [{
                req: { method: "POST", url: unit.doc.request.url },
                res: {
                    status: 200,
                    body: {
                        data: {
                            audio_url: "https://files.example.com/a.wav",
                            duration: null,
                        },
                    },
                },
            }],
        },
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: { "SECOND": 0 } });
});

Deno.test("heygen#sts: a refusal, and a voice that is not the caller's, bill nothing", async () => {
    const refused = await convert(BODY, "synthetic-speech-voice-not-ready");
    assertEquals(refused.httpStatus, 409);
    assertEquals(refused.isProviderError, true);
    assertEquals(refused.usage, { credits: {}, evidence: {} });

    const foreign = await convert(BODY, "synthetic-voice-not-public", []);
    assertEquals(foreign.httpStatus, 404);
    assertEquals(foreign.usage, { credits: {}, evidence: {} });
});

Deno.test("heygen#sts: the schema gate, with passing near twins", async () => {
    await rejects({ voice_id: CLONE });
    await rejects({
        ...BODY,
        audio: { type: "url", url: "http://cdn.example.com/take.wav" },
    });
    await rejects({ ...BODY, audio: { type: "asset_id", asset_id: "abc" } });
    await rejects({ ...BODY, seed: -1 });
    await rejects({ ...BODY, model_id: "heygen-voice-sts-0" });
    // a media URL names a host and holds no whitespace: an authority of
    // only a port, only userinfo, or both names none
    for (
        const url of [
            "https://",
            "https:///take.wav",
            "https://bad host/take.wav",
            "https://cdn.example.com/my take.wav",
            "https://cdn.example.com/take.wav\n",
            "https://:8080/take.wav",
            "https://@/take.wav",
            "https://user@/take.wav",
            "https://user@:8080/take.wav",
            "https://cdn.example.com:80a/take.wav",
        ]
    ) {
        await rejects({ ...BODY, audio: { type: "url", url } });
    }

    const unit = await testSealedUnit(ID);
    for (
        const body of [
            BODY,
            { ...BODY, seed: 0, remove_background_noise: true },
            {
                ...BODY,
                audio: {
                    type: "url",
                    url: "https://h/my%20take.wav?v=2#t=1",
                },
            },
            ...[
                "https://user@cdn.example.com:8443/take.wav",
                "https://[2001:db8::1]/take.wav",
                "https://cdn.example.com?v=2",
            ].map((url) => ({ ...BODY, audio: { type: "url", url } })),
        ]
    ) {
        // with a fixture: a conversion that cannot be sent is left
        // unanswered and asked for again, so an accepted input needs a
        // wire to reach
        await assertInputAccepted({
            unit,
            input: { body },
            mode: "replay",
            resources: OWNED,
            fixture: await loadFixture(`${FIXTURES}synthetic-speech-ok.json`),
        });
    }
});
