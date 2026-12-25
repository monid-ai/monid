import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

const ID = "getyoutubetranscript#transcript";
const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
const FREE = { credits: {}, evidence: {} };
const FLAT_BILL = { credits: { default: 1 }, evidence: { CALL: 1 } };

Deno.test(`${ID} happy (recorded 2026-12-08): text plus timestamped segments`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { queryParams: { v: "jNQXAC9IVRw", timestamps: true } },
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}happy.json`),
    });
    assertEquals(result.usage, FLAT_BILL);
    const output = result.output as Record<string, Json>;
    assertEquals(output.video_id, "jNQXAC9IVRw");
    assertEquals(output.language_code, "en");
    assertEquals(typeof output.transcript, "string");
    const segments = output.segments as Record<string, Json>[];
    assertEquals(Object.keys(segments[0]).sort(), [
        "duration",
        "start",
        "text",
    ]);
});

Deno.test(`${ID} 404 (recorded 2026-12-08): an unavailable video is data and not charged`, async () => {
    const fixture = await loadFixture(`${FIXTURES}not-found.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { queryParams: { v: "aaaaaaaaaaa" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, FREE);
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} wire: query params travel as the vendor names them, key in x-api-key`, async () => {
    const seen: { url: string; key: string | null; auth: string | null }[] = [];
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (input, init) => {
                const headers = new Headers(init?.headers);
                seen.push({
                    url: String(input),
                    key: headers.get("x-api-key"),
                    auth: headers.get("authorization"),
                });
                return Promise.resolve(
                    new Response(
                        JSON.stringify({ success: true, data: { ok: 1 } }),
                        {
                            status: 200,
                            headers: { "content-type": "application/json" },
                        },
                    ),
                );
            },
        }),
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    const out = await loaded.run({
        queryParams: {
            v: "https://youtu.be/dQw4w9WgXcQ",
            language: "es",
            timestamps: true,
            translate: "zh-CN",
        },
    });
    assertEquals(seen.length, 1);
    const url = new URL(seen[0].url);
    assertEquals(
        url.origin + url.pathname,
        "https://getyoutubetranscript.com/api/v1/transcript",
    );
    assertEquals(url.searchParams.get("v"), "https://youtu.be/dQw4w9WgXcQ");
    assertEquals(url.searchParams.get("language"), "es");
    assertEquals(url.searchParams.get("timestamps"), "true");
    assertEquals(url.searchParams.get("translate"), "zh-CN");
    assertEquals(url.searchParams.has("mode"), false);
    assertEquals(seen[0].key, "test-key");
    assertEquals(seen[0].auth, null);
    assertEquals((out as { output: Json }).output, { ok: 1 });
});

Deno.test(`${ID} schema gate: no AI mode, a well-formed translate code, v required`, async () => {
    const bad: RunInput[] = [
        { queryParams: {} },
        { queryParams: { v: "" } },
        { queryParams: { v: "dQw4w9WgXcQ", mode: "generate" } },
        { queryParams: { v: "dQw4w9WgXcQ", mode: "native" } },
        { queryParams: { v: "dQw4w9WgXcQ", translate: "spanish" } },
        { queryParams: { v: "dQw4w9WgXcQ", timestamps: "yes" } },
    ];
    for (const input of bad) {
        await assertRejects(
            async () => await estimateEndpoint(await testSealedUnit(ID), input),
            Error,
            "INVALID_INPUT",
            JSON.stringify(input),
        );
    }
    assertEquals(
        await estimateEndpoint(await testSealedUnit(ID), {
            queryParams: { v: "dQw4w9WgXcQ", translate: "pt-BR" },
        }),
        FLAT_BILL,
    );
});

Deno.test({
    name: `${ID} live (gated on GETYOUTUBETRANSCRIPT_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("getyoutubetranscript"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { queryParams: { v: "jNQXAC9IVRw" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, FLAT_BILL);
        assertEquals(
            typeof (result.output as Record<string, Json>).transcript,
            "string",
        );
    },
});
