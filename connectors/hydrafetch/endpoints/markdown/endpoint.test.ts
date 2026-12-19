import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

const ID = "hydrafetch#markdown";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT = { body: { url: "https://example.com", maxAge: 0 } };

async function replay(name: string, input: Record<string, Json> = INPUT) {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}${name}.json`);
    const result = await runEndpoint({ unit, input, mode: "replay", fixture });
    return { result, fixture };
}

Deno.test(`${ID} happy (live): one page, one credit, balance stripped`, async () => {
    const { result } = await replay("live-happy");
    assertEquals(result.httpStatus, 201);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { PAGE: 1 },
    });
    const data = (result.output as { data: Record<string, Json> }).data;
    assertEquals("usage" in data, false);
});

Deno.test(`${ID} provider error (live 400): zero usage`, async () => {
    const { result } = await replay("live-provider-error", {
        body: { url: "not a url at all" },
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.isProviderError, true);
});

Deno.test(`${ID}: the wire body carries the 80 s time budget unless the caller sets one`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}live-happy.json`);
    const sent: Json[] = [];
    const realFetch = globalThis.fetch;
    const hadKey = Deno.env.get("HYDRAFETCH_CREDENTIALS_API_KEY");
    Deno.env.set("HYDRAFETCH_CREDENTIALS_API_KEY", "test-key");
    globalThis.fetch = (_input, init) => {
        sent.push(JSON.parse(String(init?.body)));
        return Promise.resolve(
            new Response(JSON.stringify(fixture.calls[0].res.body), {
                status: 201,
                headers: { "content-type": "application/json" },
            }),
        );
    };
    try {
        const bodies: Record<string, Json>[] = [
            { url: "https://example.com" },
            { url: "https://example.com", timeout: 30_000 },
        ];
        for (const body of bodies) {
            await runEndpoint({
                unit,
                input: { body },
                mode: "record",
                sink: [],
            });
        }
    } finally {
        globalThis.fetch = realFetch;
        if (hadKey === undefined) {
            Deno.env.delete("HYDRAFETCH_CREDENTIALS_API_KEY");
        } else Deno.env.set("HYDRAFETCH_CREDENTIALS_API_KEY", hadKey);
    }
    assertEquals(sent, [
        { url: "https://example.com", timeout: 80_000 },
        { url: "https://example.com", timeout: 30_000 },
    ]);
});

Deno.test(`${ID}: a time budget past 80 s is refused before any call`, async () => {
    const unit = await testSealedUnit(ID);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: {
                    body: { url: "https://example.com", timeout: 90_000 },
                },
                mode: "replay",
            }),
        Error,
        "INVALID_INPUT",
    );
});
