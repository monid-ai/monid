import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

/**
 * vidkraken#download — every chain is SYNTHETIC (no Vid Kraken key is held
 * in this repo); shapes follow https://vidkraken.com/openapi.yaml. Dollar
 * amounts below are LITERAL ($0.002 per MB), never re-derived from the doc.
 * Rate source: the vendor's marketplace rate, confirmed 2026-12-08 (see
 * provider.ts).
 */

const ID = "vidkraken#download";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const INPUT = { body: { url: "https://youtu.be/dQw4w9WgXcQ", format: "720" } };

const replay = async (name: string, input: { body: Json } = INPUT) =>
    runEndpoint({
        unit: await testSealedUnit(ID),
        input,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}${name}.json`),
    });

Deno.test("vidkraken: identity, url, lifecycle and no consolidate", async () => {
    const doc = (await testBundle()).endpoints[ID];
    assertEquals(doc.request.url, "https://vidkraken.com/api/v2/download");
    assert(doc.lifecycle?.start && doc.lifecycle?.poll);
    assertEquals(doc.lifecycle?.stop, undefined);
    assertEquals(doc.usage.consolidate, undefined);
});

Deno.test("vidkraken: completed download settles on billedBandwidthMb at $0.002/MB", async () => {
    const result = await replay("synthetic-download-completed");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // 37 MB x $0.002
    assertEquals(result.usage, {
        credits: { default: 0.074 },
        evidence: { CREDIT: 37 },
    });
    const output = result.output as Record<string, Json>;
    assertEquals(output.status, "COMPLETED");
    assertEquals(
        output.downloadUrl,
        "https://proxy.vidkraken.com/media/69cfc45e8a3b4d2f9c1e0a7b.mp4",
    );
    assertEquals(output.fileSize, 36238000);
    assertEquals(result.timing.attempts, 2);
});

Deno.test("vidkraken: FAILED job → synthesized 422, zero usage, errorCode as data", async () => {
    const result = await replay("synthetic-download-failed");
    assertEquals(result.isProviderError, true);
    assertEquals(result.httpStatus, 422);
    assertEquals(result.providerHttpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as Record<string, Json>).errorCode,
        "AGE_RESTRICTED",
    );
});

Deno.test("vidkraken: completed with unknown size → success, zero usage", async () => {
    const result = await replay("synthetic-download-no-size");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("vidkraken: rejected submit (429) is data, zero usage", async () => {
    const result = await replay("synthetic-submit-rejected");
    assertEquals(result.isProviderError, true);
    assertEquals(result.httpStatus, 429);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as Record<string, Json>).code,
        "TOO_MANY_PENDING",
    );
});

Deno.test("vidkraken: a failing status GET throws rather than abandoning the job", async () => {
    await assertRejects(
        () => replay("synthetic-poll-failed"),
        Error,
        "503",
    );
});

Deno.test("vidkraken: submit sends the caller body verbatim with a run-stable Idempotency-Key", async () => {
    const seen: {
        method: string;
        url: string;
        headers: Headers;
        body?: string;
    }[] = [];
    const json = (body: Json) =>
        new Response(JSON.stringify(body), {
            status: 200,
            headers: { "content-type": "application/json" },
        });
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (input, init) => {
                seen.push({
                    method: init?.method ?? "GET",
                    url: String(input),
                    headers: new Headers(init?.headers),
                    body: init?.body as string | undefined,
                });
                return Promise.resolve(
                    seen.length === 1
                        ? json({ jobId: "j1", status: "IN_QUEUE" })
                        : json({
                            jobId: "j1",
                            status: "COMPLETED",
                            downloadUrl:
                                "https://proxy.vidkraken.com/media/j1.mp3",
                            billedBandwidthMb: 20,
                        }),
                );
            },
        }),
        sleep: () => Promise.resolve(),
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    const clip = {
        url: "https://youtu.be/dQw4w9WgXcQ",
        format: "audio-mp3",
        startTime: 30,
        endTime: 90,
        language: "en-US",
    };
    const result = await loaded.run({ body: clip });
    assertEquals(result.usage.credits, { default: 0.04 }); // 20 MB minimum
    assertEquals(seen[0].method, "POST");
    assertEquals(seen[0].url, "https://vidkraken.com/api/v2/download");
    assertEquals(JSON.parse(seen[0].body ?? ""), clip);
    assertEquals(seen[0].headers.get("authorization"), "Bearer test-key");
    assert(
        seen[0].headers.get("idempotency-key")?.startsWith("monid-"),
        "Idempotency-Key from the run id",
    );
    assertEquals(seen[1].method, "GET");
    assertEquals(seen[1].url, "https://vidkraken.com/api/v2/download/j1");
    assertEquals(seen[1].headers.get("authorization"), "Bearer test-key");
});

/** Estimates are PURE — a transport that rejects proves no IO happens. */
async function estimate(body: Json) {
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: () => Promise.reject(new Error("estimate must not do IO")),
        }),
    });
    return (await engine.load(await testSealedUnit(ID))).estimate({ body });
}

Deno.test("vidkraken: the hold is the per-format average size", async () => {
    const url = "https://youtu.be/dQw4w9WgXcQ";
    // format defaults to audio
    assertEquals(await estimate({ url }), {
        credits: { default: 0.06 },
        evidence: { CREDIT: 30 },
    });
    const rows: [string, number, number][] = [
        ["1080", 310, 0.62],
        ["720", 100, 0.2],
        ["480", 90, 0.18],
        ["360", 50, 0.1],
        ["audio-aac", 30, 0.06],
        ["audio-mp3", 60, 0.12],
    ];
    for (const [format, mb, usd] of rows) {
        assertEquals(await estimate({ url, format }), {
            credits: { default: usd },
            evidence: { CREDIT: mb },
        }, format);
    }
});

Deno.test("vidkraken: the input schema rejects before the wire", async () => {
    const url = "https://youtu.be/dQw4w9WgXcQ";
    const bad: [Json, string][] = [
        [{}, "missing url"],
        [{ url, format: "4k" }, "unknown format"],
        [{ url, startTime: -1 }, "negative start"],
        [{ url, endTime: 0 }, "zero end"],
        [{ url, startTime: 1.5 }, "fractional start"],
        [{ url, language: "english!" }, "bad BCP-47"],
        [{ url, webhookUrl: "https://example.test/h" }, "webhook not exposed"],
    ];
    for (const [body, why] of bad) {
        await assertRejects(() => estimate(body), Error, "INVALID_INPUT", why);
    }
});

Deno.test({
    name:
        "vidkraken#download live: downloads a short audio track and bills its MB",
    ignore: liveSkip("vidkraken"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { url: "https://youtu.be/jNQXAC9IVRw" } },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        const output = result.output as Record<string, Json>;
        assert(typeof output.downloadUrl === "string");
        // shape, not amounts: whole MB, at least the 20 MB minimum
        const mb = (result.usage.evidence as Record<string, number>).CREDIT;
        assert(Number.isInteger(mb) && mb >= 20);
        const usd = (result.usage.credits as Record<string, number>).default;
        assert(typeof usd === "number" && usd > 0);
    },
});
