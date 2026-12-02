import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    assertInputAccepted,
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

/**
 * Image-to-video. The run protocol and the clip card are text-to-video's
 * (one fn each, asserted in provider.test.ts) and are exercised there;
 * this suite pins that the card applies here and this mode's own gate.
 * No live test: it needs a caller-supplied public image.
 */

const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "heygen#v1/video/heygen-video-1-i2v";
const BODY = {
    prompt: "the boat drifts out; water lapping",
    image: { type: "url", url: "https://cdn.example.com/boat.png" },
    resolution: "1080p",
};

const run = async (body: RunInput["body"], fixture: string) =>
    await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}${fixture}.json`),
    });

const rejects = async (body: RunInput["body"]) =>
    await assertRejects(
        async () => await estimateEndpoint(await testSealedUnit(ID), { body }),
        Error,
        "INVALID_INPUT",
        JSON.stringify(body),
    );

Deno.test("heygen#i2v: settles on the clip card at the requested resolution", async () => {
    const fixture = await loadFixture(
        `${FIXTURES}synthetic-video-completed.json`,
    );
    const result = await run(BODY, "synthetic-video-completed");
    assertEquals(result.httpStatus, 200);
    // 5 seconds x $0.075
    assertEquals(result.usage, {
        credits: { default: 0.375 },
        evidence: { "1080p_second": 5 },
    });
    assertEquals(
        result.output,
        (fixture.calls[2].res.body as Record<string, Json>).data,
    );

    const long = await run(
        { ...BODY, duration: 16 },
        "synthetic-video-long",
    );
    // past 15 seconds, the same line and rate
    assertEquals(long.usage, {
        credits: { default: 1.2 },
        evidence: { "1080p_second": 16 },
    });
});

Deno.test("heygen#i2v: a refused submit is provider data, zero usage", async () => {
    const result = await run(BODY, "synthetic-video-submit-rejected");
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("heygen#i2v: the schema gate, with passing near twins", async () => {
    const { image: _image, ...noImage } = BODY;
    await rejects(noImage);
    const withImage = (image: Json) => ({ ...BODY, image });
    // a public https file only
    await rejects(
        withImage({ type: "url", url: "http://cdn.example.com/a.png" }),
    );
    await rejects(
        withImage({ type: "url", url: "data:image/png;base64,AAAA" }),
    );
    // an asset id would name a file in the workspace every caller shares
    await rejects(withImage({ type: "asset_id", asset_id: "abc" }));
    await rejects(
        withImage({ type: "base64", media_type: "image/png", data: "AAAA" }),
    );
    // HeyGen ignores it in this mode, so it is not offered
    await rejects({ ...BODY, aspect_ratio: "16:9" });
    await rejects({ ...BODY, mode: "text_to_video" });

    // With a fixture: a submit that cannot be sent is left unanswered and
    // sent again (schema/video.ts), so an accepted input needs a wire to
    // reach, as it does in outbound-dev's batch suite.
    const accepted = await loadFixture(
        `${FIXTURES}synthetic-video-completed.json`,
    );
    const unit = await testSealedUnit(ID);
    for (
        const body of [
            BODY,
            withImage({ type: "url", url: "https://cdn.example.com/a.jpg" }),
            { ...BODY, mode: "image_to_video", duration: "auto" },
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
