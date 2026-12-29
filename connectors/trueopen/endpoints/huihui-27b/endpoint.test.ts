import { assertAlmostEquals, assertEquals, assertRejects } from "@std/assert";

import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";
const id = "trueopen#v1/chat/huihui-27b";
const input = { body: { messages: [{ role: "user", content: "Say hello." }] } };
const fixtures = fromFileUrl(new URL("../../fixtures/", import.meta.url));
for (
    const [name, status] of [["standard", 200], ["cached", 200], [
        "invalid",
        502,
    ], ["busy", 429]] as const
) {
    Deno.test(id + " replay " + name, async () => {
        const unit = await testSealedUnit(id);
        const fixture = await loadFixture(
            fixtures + "synthetic-chat-" + name + ".json",
        );
        const result = await runEndpoint({
            unit,
            input,
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, status);
        assertEquals(result.isProviderError, status !== 200);
        if (status !== 502) {
            assertEquals(result.output, fixture.calls[0].res.body);
        }
        if (status === 200) {
            assertEquals(
                result.usage.evidence,
                name === "cached"
                    ? { input_token: 432, cached_token: 1568, output_token: 48 }
                    : { input_token: 20, cached_token: 0, output_token: 2 },
            );
            assertAlmostEquals(
                result.usage.credits.default,
                name === "cached" ? 0.0004 : 0.000009,
                1e-12,
            );
        } else assertEquals(result.usage, { credits: {}, evidence: {} });
    });
}
Deno.test(id + " sends a fixed non-streaming model and defaults", async () => {
    const fixture = await loadFixture(
        fixtures + "synthetic-chat-standard.json",
    );
    const loaded = await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (url, init) => {
                assertEquals(
                    String(url),
                    "https://llm.trueopen.ai/v1/chat/completions",
                );
                assertEquals(init?.method, "POST");
                assertEquals(
                    new Headers(init?.headers).get("authorization"),
                    "Bearer test-key",
                );
                assertEquals(
                    JSON.parse(String(init?.body)),
                    fixture.calls[0].req.body,
                );
                return Promise.resolve(
                    Response.json(fixture.calls[0].res.body),
                );
            },
        }),
    }).load(await testSealedUnit(id));
    assertEquals((await loaded.run(input)).httpStatus, 200);
});
Deno.test(
    id + " validates limits and estimates multilingual input",
    async () => {
        const unit = await testSealedUnit(id);
        const estimate = await estimateEndpoint(unit, {
            body: {
                messages: [{ role: "user", content: "猫🐈" }],
                max_tokens: 64,
            },
        });
        assertEquals(estimate.evidence, {
            input_token: 23,
            cached_token: 0,
            output_token: 64,
        });
        const invalid: Record<string, string | number | boolean | never[]>[] = [
            { max_tokens: 0 },
            { max_tokens: 32769 },
            { messages: [] },
            { model: "other" },
            { stream: true },
        ];
        for (const patch of invalid) {
            await assertRejects(
                () =>
                    estimateEndpoint(unit, {
                        body: { ...input.body, ...patch },
                    }),
                Error,
                "INVALID_INPUT",
            );
        }
    },
);
Deno.test({
    name: id + " live",
    ignore: liveSkip("trueopen"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input,
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
    },
});
