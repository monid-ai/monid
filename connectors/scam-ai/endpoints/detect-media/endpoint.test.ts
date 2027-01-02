import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

// Native rate table: https://scam.ai/docs/credits-and-limits (checked 2026-12-31).
// Image: 1; video: 1 per scored frame, max 20; audio: 3 for the first 3 minutes, then 1 per started minute.
// The settlement assertions below check the response's credits_used meter.
const ID = "scam-ai#v1/detections";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT = { body: { url: "https://example.com/ai-portrait.png" } };
const VIDEO_INPUT = { body: { url: "https://example.com/interview-clip.mp4" } };

Deno.test(`${ID} happy (synthetic): an image run sends the expected request and settles one credit`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
        assertRequest: async (request) => {
            assertEquals(await request.json(), INPUT.body);
            assertEquals(request.headers.has("x-api-key"), true);
        },
    });
    assertEquals(result.httpStatus, 200);
    // The vendor's meter says 1; the fold ceil(1 / 1) × 1 agrees: no mismatch.
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { CREDIT: 1 },
    });
    // consolidate lifted credits_used out of the payload as the claim.
    const { credits_used: _settled, ...body } = fixture.calls[0].res
        .body as Record<string, Json>;
    assertEquals(result.output, body);
});

Deno.test(`${ID} happy (synthetic): a video run sends the expected request, preserves output and settles per scored frame`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-video-happy.json`,
    );
    const result = await runEndpoint({
        unit,
        input: VIDEO_INPUT,
        mode: "replay",
        fixture,
        assertRequest: async (request) => {
            assertEquals(await request.json(), VIDEO_INPUT.body);
            assertEquals(request.headers.has("x-api-key"), true);
        },
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 12 },
        evidence: { CREDIT: 12 },
    });
    const { credits_used: _settled, ...body } = fixture.calls[0].res
        .body as Record<string, Json>;
    assertEquals(result.output, body);
});

Deno.test(`${ID} happy (recorded): an image run preserves the response payload`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}recorded-image-happy.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: fixture.calls[0].req.body },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { CREDIT: 1 },
    });
    const { credits_used: _settled, ...body } = fixture.calls[0].res
        .body as Record<string, Json>;
    assertEquals(
        ((result.output as Record<string, Json>).media as Record<string, Json>)
            .type,
        "image",
    );
    assertEquals((result.output as Record<string, Json>).media, body.media);
    assertEquals(result.output, body);
});

Deno.test(`${ID} happy (recorded): a video run preserves the response payload`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}recorded-video-happy.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: fixture.calls[0].req.body },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 5 },
        evidence: { CREDIT: 5 },
    });
    const { credits_used: _settled, ...body } = fixture.calls[0].res
        .body as Record<string, Json>;
    assertEquals(
        ((result.output as Record<string, Json>).media as Record<string, Json>)
            .type,
        "video",
    );
    assertEquals((result.output as Record<string, Json>).media, body.media);
    assertEquals(result.output, body);
});

Deno.test(`${ID}: a 200 without the vendor's meter fails instead of settling zero`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    delete (fixture.calls[0].res.body as Record<string, Json>).credits_used;
    await assertRejects(
        () => runEndpoint({ unit, input: INPUT, mode: "replay", fixture }),
        Error,
        "$.credits_used",
    );
});

Deno.test(`${ID} provider error (synthetic 402): zero usage, digested body`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-provider-error.json`,
    );
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 402);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as Record<string, Json>;
    assertEquals(output.code, "INSUFFICIENT_CREDITS");
    assertEquals(typeof output.message, "string");
});

Deno.test(`${ID} compiled input gate: HTTPS passes; HTTP and extra fields fail`, async () => {
    const unit = await testSealedUnit(ID);
    // Change only the rejected HTTP URL's scheme: the pure estimate validates
    // the compiled input without making any transport calls.
    assertEquals(
        await estimateEndpoint(unit, {
            body: { url: "https://insecure.example.com/frame.png" },
        }),
        { credits: { default: 1 }, evidence: { CREDIT: 1 } },
    );
    for (
        const url of [
            "https://example.com",
            "https://example.com?id=1",
            "https://example.com:8443/a.png",
            "https://user:pass@example.com/a@b:c.png",
            "https://[2001:db8::1]:443/a.png",
            "https://例え.jp/a.png",
        ]
    ) {
        assertEquals(
            (await estimateEndpoint(unit, { body: { url } })).credits,
            {
                default: 1,
            },
        );
    }
    const bad: Json[] = [
        {},
        { url: "http://insecure.example.com/frame.png" },
        { url: 42 },
        { url: "https://?" },
        { url: "https://#" },
        { url: "https:///a.png" },
        { url: "https://:443/a.png" },
        { url: "https://@/a.png" },
        { url: "https://user@/a.png" },
        { url: "https://user@:443/a.png" },
        { url: "https://user:pass@?" },
        { url: "https://example.com/a.png", extra: true },
        { url: "https://example.com/a.png", thumbnails: true },
        { url: "https://example.com/a.png", thumbnails: false },
    ];
    for (const body of bad) {
        await assertRejects(
            () => runEndpoint({ unit, input: { body }, mode: "replay" }),
            Error,
            "INVALID_INPUT",
        );
    }
});

Deno.test(`${ID} link refusal: the compiled connector preserves flat error codes and messages`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-provider-error.json`,
    );
    fixture.calls[0].res.status = 422;
    fixture.calls[0].res.body = {
        success: false,
        error: "LINK_NOT_RESOLVABLE",
        message: "The link does not resolve to supported media.",
        retryable: false,
    };
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 422);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        code: "LINK_NOT_RESOLVABLE",
        message: "The link does not resolve to supported media.",
        raw: fixture.calls[0].res.body,
    });
});

Deno.test(`${ID} zero-charge success: a duplicate preserves its reason and settles zero`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const body = fixture.calls[0].res.body as Record<string, Json>;
    body.credits_used = 0;
    body.zero_charge_reason = "duplicate";
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: { CREDIT: 0 } });
    const { credits_used: _settled, ...output } = body;
    assertEquals(result.output, output);
});

Deno.test({
    name: `${ID} live (gated on SCAM_AI_API_KEY)`,
    ignore: liveSkip("scam-ai"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: {
                body: {
                    url: "https://upload.wikimedia.org/wikipedia/commons/3/3f/JPEG_example_flower.jpg",
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(Object.keys(result.usage.evidence), ["CREDIT"]);
        const output = result.output as Record<string, Json>;
        assertEquals(
            ["LIKELY_REAL", "ALERT", "LIKELY_AI"].includes(
                output.verdict as string,
            ),
            true,
            JSON.stringify(result.output),
        );
    },
});
