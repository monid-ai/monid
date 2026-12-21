import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    type Fixture,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { presented, SHARED_FIXTURES } from "../../test-data.ts";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const ID = "fiber#person/by-email";
const fixture = (name: string) => loadFixture(`${fixturesDir}${name}.json`);
const withResponse = (
    f: Fixture,
    res: { status: number; body: Json },
): Fixture => ({ ...f, calls: [{ ...f.calls[0], res }] });

Deno.test(`${ID} found: one person draws one lookup, receipt stripped`, async () => {
    const happy = await fixture("happy");
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { email: "billg@microsoft.com" } },
        mode: "replay",
        fixture: happy,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { RESULT: 1 },
    });
    // the one recorded person, minus the receipt and advice
    assertEquals(result.output, presented(happy.calls[0].res.body));
});

Deno.test(`${ID} miss: 200 with nothing found draws nothing`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { email: "nobody@example.com" } },
        mode: "replay",
        fixture: await fixture("synthetic-miss"),
    });
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test(`${ID} disposable domain: 200 with Fiber's rejection, draws nothing`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { email: "asdfghjkl@mailinator.com" } },
        mode: "replay",
        fixture: await fixture("rejected"),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
    const output = (result.output as {
        output: { data: Json[]; rejection: { reason: string } };
    }).output;
    assertEquals(output.data, []);
    assertEquals(output.rejection.reason, "disposable_or_anonymous_email");
});

Deno.test(`${ID} an address that cannot be resolved (404): Fiber's reason kept, zero usage`, async () => {
    const message = "This email cannot be resolved to a person: junk_username";
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { email: "asdf@example.com" } },
        mode: "replay",
        fixture: withResponse(await fixture("happy"), {
            status: 404,
            body: { message, advice: ["Try another address."] },
        }),
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, { message });
});

Deno.test(`${ID} opted out (410): Fiber's message kept, zero usage`, async () => {
    const optedOut = await loadFixture(
        `${SHARED_FIXTURES}synthetic-opted-out.json`,
    );
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { email: "optedout@example.com" } },
        mode: "replay",
        fixture: optedOut,
    });
    assertEquals(result.httpStatus, 410);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: (optedOut.calls[0].res.body as { message: string }).message,
    });
});

Deno.test(`${ID} estimate: one lookup`, async () => {
    const usage = await estimateEndpoint(await testSealedUnit(ID), {
        body: { email: "billg@microsoft.com" },
    });
    assertEquals(usage, { credits: { default: 2 }, evidence: { RESULT: 1 } });
});

Deno.test(`${ID} input gate: a malformed email is rejected before the wire`, async () => {
    await assertRejects(
        async () =>
            await runEndpoint({
                unit: await testSealedUnit(ID),
                input: { body: { email: "not-an-email" } },
                mode: "replay",
            }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test({
    name: `${ID} live (gated on FIBER_API_KEY)`,
    ignore: liveSkip("fiber"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { email: "billg@microsoft.com" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        // shape, not amounts: a valid lookup can miss (empty data)
        const output = result.output as { output?: { data?: unknown } };
        assert(Array.isArray(output.output?.data), JSON.stringify(output));
    },
});
