import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { RunInput } from "@shared/core";
import {
    assertInputAccepted,
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

/**
 * Reference-to-video: its own card (output seconds and reference-video
 * seconds on one line, images past the first two on another), its own
 * estimate and evidence, and its gate. The run protocol is text-to-video's
 * and is exercised there. No live test: it needs caller-supplied public
 * reference media.
 */

const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "heygen#v1/video/heygen-video-1-r2v";
const asset = (name: string) => ({
    type: "url",
    url: `https://cdn.example.com/${name}`,
});
const images = (count: number) =>
    Array.from({ length: count }, (_, i) => asset(`${i}.jpg`));
const BODY = {
    prompt: "<Picture 1> walks through the street in <Video 1>",
    resolution: "768p",
    reference_images: images(1),
};

const run = async (body: RunInput["body"], fixture: string) =>
    await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}${fixture}.json`),
    });

const estimate = async (body: RunInput["body"]) =>
    (await estimateEndpoint(await testSealedUnit(ID), { body })).evidence;

const rejects = async (body: RunInput["body"]) =>
    await assertRejects(
        async () => await estimateEndpoint(await testSealedUnit(ID), { body }),
        Error,
        "INVALID_INPUT",
        JSON.stringify(body),
    );

Deno.test("heygen#r2v: output seconds, the reference seconds read, and images past two", async () => {
    const result = await run(
        {
            ...BODY,
            reference_images: images(3),
            reference_videos: [asset("walk.mp4")],
        },
        "synthetic-video-reference",
    );
    assertEquals(result.httpStatus, 200);
    // 5 output seconds + 4.2 read = 9.2, which the fold bills as 10
    // whole seconds x $0.05, and one image past the two free ones at $0.04
    assertEquals(result.usage, {
        credits: { default: 0.54 },
        evidence: { "768p_second": 9.2, "reference_image": 1 },
    });
});

Deno.test("heygen#r2v: with no reference video read and two images, only output seconds bill", async () => {
    const result = await run(
        { ...BODY, reference_images: images(2) },
        "synthetic-video-completed",
    );
    // 5 x $0.05; the image line is absent, not zero
    assertEquals(result.usage, {
        credits: { default: 0.25 },
        evidence: { "768p_second": 5 },
    });
});

Deno.test("heygen#r2v: any reference video reserves the whole 15-second budget", async () => {
    assertEquals(await estimate(BODY), { "768p_second": 5 });
    // one clip or three: the budget is shared, not per clip
    for (const videos of [1, 3]) {
        assertEquals(
            await estimate({
                ...BODY,
                duration: 10,
                reference_videos: Array.from(
                    { length: videos },
                    (_, i) => asset(`${i}.mp4`),
                ),
            }),
            { "768p_second": 25 },
        );
    }
    // auto resolves to at most 15 in this mode
    assertEquals(
        await estimate({ ...BODY, resolution: "2k", duration: "auto" }),
        { "2k_second": 15 },
    );
    assertEquals(
        await estimate({ ...BODY, reference_images: images(9) }),
        { "768p_second": 5, "reference_image": 7 },
    );
    // reference audio is free
    assertEquals(
        await estimate({ ...BODY, reference_audio: [asset("voice.wav")] }),
        { "768p_second": 5 },
    );
});

Deno.test("heygen#r2v: a job reporting no seconds bills zero, images included", async () => {
    const unit = await testSealedUnit(ID);
    const origin = new URL(unit.doc.request.url).origin;
    const result = await runEndpoint({
        unit,
        input: { body: { ...BODY, reference_images: images(5) } },
        mode: "replay",
        fixture: {
            name: "completed-nulls",
            description:
                "a completed job whose duration and input_video_duration " +
                "are both null, as HeyGen writes absent fields",
            calls: [
                {
                    req: { method: "POST", url: unit.doc.request.url },
                    res: { status: 202, body: { data: { video_id: "v1" } } },
                },
                {
                    req: {
                        method: "GET",
                        url: `${origin}/v3/models/videos/v1`,
                    },
                    res: {
                        status: 200,
                        body: {
                            data: {
                                video_id: "v1",
                                status: "completed",
                                duration: null,
                                input_video_duration: null,
                            },
                        },
                    },
                },
            ],
        },
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: {},
        evidence: { "768p_second": 0 },
    });
});

Deno.test("heygen#r2v: a failed job and a refused submit bill nothing", async () => {
    const failed = await run(BODY, "synthetic-video-failed");
    assertEquals(failed.httpStatus, 500);
    assertEquals(failed.usage, { credits: {}, evidence: {} });
    const refused = await run(BODY, "synthetic-video-submit-rejected");
    assertEquals(refused.httpStatus, 400);
    assertEquals(refused.isProviderError, true);
    assertEquals(refused.usage, { credits: {}, evidence: {} });
});

Deno.test("heygen#r2v: the schema gate, with passing near twins", async () => {
    const { resolution: _resolution, ...noResolution } = BODY;
    await rejects(noResolution);
    // this mode stops at 15 seconds here
    await rejects({ ...BODY, duration: 16 });
    await rejects({ ...BODY, reference_images: images(10) });
    await rejects({
        ...BODY,
        reference_videos: Array.from({ length: 4 }, () => asset("a.mp4")),
    });
    await rejects({
        ...BODY,
        reference_audio: Array.from({ length: 4 }, () => asset("a.wav")),
    });
    await rejects({ ...BODY, image: asset("first.png") });

    // With a fixture: a submit that cannot be sent is left unanswered and
    // sent again (schema/video.ts), so an accepted input needs a wire to
    // reach, as it does in outbound-dev's batch suite.
    const accepted = await loadFixture(
        `${FIXTURES}synthetic-video-completed.json`,
    );
    const unit = await testSealedUnit(ID);
    for (
        const body of [
            { ...BODY, duration: 15 },
            { ...BODY, reference_images: images(9) },
            { ...BODY, aspect_ratio: "adaptive" },
            {
                ...BODY,
                reference_videos: Array.from(
                    { length: 3 },
                    () => asset("a.mp4"),
                ),
                reference_audio: Array.from(
                    { length: 3 },
                    () => asset("a.wav"),
                ),
            },
        ]
    ) {
        await assertInputAccepted({
            unit,
            input: { body },
            mode: "replay",
            fixture: accepted,
        });
    }
});
