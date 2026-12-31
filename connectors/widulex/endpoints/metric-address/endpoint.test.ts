import { assert, assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import {
    assertInputAccepted,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "widulex#mcp/metric_address";

Deno.test(`${ID} happy: $0.02, parsed dashboard payload matches the fixture`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}metric_address.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: { address: "0x06a75ec1fd73c61569b43308759068e4f7785462" },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.02 },
        evidence: { CALL: 1 },
    });
    const body = fixture.calls[0].res.body as {
        result: { content: { text: string }[] };
    };
    assertEquals(result.output, JSON.parse(body.result.content[0].text));
});

Deno.test(`${ID} provider error (isError: true): data, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-tool-error.json`,
    );
    const result = await runEndpoint({
        unit,
        input: {
            body: { address: "0x06a75ec1fd73c61569b43308759068e4f7785462" },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 502);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as { message: string; raw: Json };
    assertEquals(
        output.message,
        "Error: position 99999999 not found in the current lifetime universe",
    );
    assert("raw" in output);
});

Deno.test(`${ID} schema gate: bad input refused, near twin accepted`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}metric_address.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { body: {} },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    await assertInputAccepted({
        unit,
        input: {
            body: { address: "0x06a75ec1fd73c61569b43308759068e4f7785462" },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test({
    name: `${ID} live (gated on WIDULEX_API_KEY)`,
    ignore: liveSkip("widulex"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: {
                body: { address: "0x06a75ec1fd73c61569b43308759068e4f7785462" },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, {
            credits: { default: 0.02 },
            evidence: { CALL: 1 },
        });
        const output = result.output as Record<string, Json>;
        assertEquals(typeof output.source, "string");
    },
});
