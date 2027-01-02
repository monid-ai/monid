import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

/**
 * `#quotes`: the free pre-flight. Both chains are REAL recordings
 * (2026-12-14, prod, a test key): the 19-second "Me at the zoo" quote and
 * an unavailable video's 400.
 */

const ID = "transcribe-so#quotes";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ZOO = "https://www.youtube.com/watch?v=jNQXAC9IVRw";
/** The quoted row's id in quote-ok.json: it must never reach the output. */
const QUOTE_ID = "97766";

async function run(fixture: string, input: RunInput) {
    return await runEndpoint({
        unit: await testSealedUnit(ID),
        input,
        mode: "replay",
        fixture: await loadFixture(`${chains}${fixture}`),
    });
}

Deno.test("transcribe-so#quotes: the RECORDED quote returns the price facts only, free", async () => {
    const result = await run("quote-ok.json", { body: { url: ZOO } });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    // the test account has included hours, so its retail_usd reads 0 (the
    // recording is kept as observed, never edited into a charge)
    assertEquals(result.output, {
        duration_seconds: 19,
        billed_minutes: 1,
        retail_usd: 0,
        retail_usd_per_min: 0.0167,
        retail_usd_per_hour: 1,
        title: "Me at the zoo",
        language: "auto",
        detected_language: null,
    });
    const text = JSON.stringify(result.output);
    assert(!text.includes(QUOTE_ID), "the quote id never rides the output");
    assert(!text.includes("pro"), "the connector account's plan never rides");
});

Deno.test("transcribe-so#quotes: an unavailable video is the vendor's 400, verbatim, free", async () => {
    const result = await run("quote-unavailable.json", {
        body: { url: "https://www.youtube.com/watch?v=zzzzzzzzzz0" },
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as { error: Record<string, unknown> };
    assertEquals(output.error.code, "invalid_request");
    assertEquals(output.error.reason, "youtube_private_or_unavailable");
});

Deno.test("transcribe-so#quotes: the wire body derives source from the host and defaults language", async () => {
    const sent: Json[] = [];
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (_input, init) => {
                sent.push(JSON.parse(String(init?.body)));
                return Promise.resolve(
                    new Response(JSON.stringify({ error: { code: "x" } }), {
                        status: 400,
                        headers: { "content-type": "application/json" },
                    }),
                );
            },
        }),
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    await loaded.run({ body: { url: "https://youtu.be/jNQXAC9IVRw" } });
    await loaded.run({
        body: {
            url: "https://open.spotify.com/episode/abc",
            language: "ko",
        },
    });
    await loaded.run({ body: { url: "https://example.test/a.mp3" } });
    assertEquals(sent, [
        {
            source: "youtube",
            url: "https://youtu.be/jNQXAC9IVRw",
            language: "auto",
        },
        {
            source: "platform_url",
            url: "https://open.spotify.com/episode/abc",
            language: "ko",
        },
        {
            source: "external_url",
            url: "https://example.test/a.mp3",
            language: "auto",
        },
    ]);
});

Deno.test("transcribe-so#quotes: the output allowlist always applies, even to an unexpected 2xx shape", async () => {
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: () =>
                Promise.resolve(
                    new Response(
                        JSON.stringify({
                            transcription_id: 4821,
                            subscription_tier: "pro",
                            title: "Me at the zoo",
                        }),
                        {
                            status: 200,
                            headers: { "content-type": "application/json" },
                        },
                    ),
                ),
        }),
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    const result = await loaded.run({ body: { url: ZOO } });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.output, { title: "Me at the zoo" });
});

Deno.test("transcribe-so#quotes: the input gate rejects before the wire", async () => {
    const unit = await testSealedUnit(ID);
    const rejects = async (body: Json, why: string) => {
        await assertRejects(
            () => runEndpoint({ unit, input: { body }, mode: "replay" }),
            Error,
            "INVALID_INPUT",
            why,
        );
    };
    await rejects({}, "missing url");
    await rejects({ url: "ftp://example.test/a.mp3" }, "ftp url");
    await rejects(
        { url: ZOO, max_charge_usd: 0.1 },
        "a quote takes no ceiling",
    );
    await rejects({ url: ZOO, formats: ["srt"] }, "a quote has no artifacts");
    await rejects({ url: ZOO, source: "youtube" }, "source is derived");
    await rejects(
        { url: ZOO, duration_seconds: 19 },
        "the server probes the duration",
    );
});

Deno.test("transcribe-so#quotes: FREE, a sync endpoint (no lifecycle), same dollars pool", async () => {
    const bundle = await testBundle();
    const doc = bundle.endpoints[ID];
    assertEquals(doc.request.url, "https://transcribe.so/api/v1/quotes");
    assertEquals(doc.usage.model, { kind: "FREE" });
    assertEquals(doc.lifecycle, undefined);
    assertEquals(doc.meta.categories, ["speech"]);
});

Deno.test({
    name: "transcribe-so#quotes live: prices the 19-second video, free",
    ignore: liveSkip("transcribe-so"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { url: ZOO } },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.usage, { credits: {}, evidence: {} });
        const output = result.output as Record<string, unknown>;
        assertEquals(output.billed_minutes, 1);
        assert(!("transcription_id" in output));
    },
});
