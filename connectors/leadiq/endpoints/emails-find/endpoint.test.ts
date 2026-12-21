import { assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const ID = "leadiq#v1/emails/find";
const CLUE = { personId: "example-person-001" };

Deno.test(`${ID} happy (recorded): found draws one work email`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: { body: CLUE },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { work_email: 1 },
        evidence: { RESULT: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
    // one clue, one possible draw
    assertEquals(await estimateEndpoint(unit, { body: CLUE }), {
        credits: { work_email: 1 },
        evidence: { RESULT: 1 },
    });
});

Deno.test(`${ID} miss (synthetic): found false is a free 200`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-miss.json`);
    const result = await runEndpoint({
        unit,
        input: { body: CLUE },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test(`${ID} provider error (synthetic 402, out of credits): data, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-provider-error.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: CLUE },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 402);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} schema gate: single-field rules hold before the wire; the cross-field rule is LeadIQ's`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const rejected: Json[] = [
        { email: "person@" },
        { personId: "" },
        // a phone number is never a clue; .strict() says so before the wire
        { phone: "+15555550101" },
        { fullName: "Example Person", company: { website: "example.com" } },
    ];
    for (const body of rejected) {
        await assertRejects(
            () =>
                runEndpoint({ unit, input: { body }, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    // every clue family passes — including a bare name, which only LeadIQ
    // can refuse (a .refine cannot survive compilation; it is in `notes`)
    const accepted: Json[] = [
        { email: "person1@example.com" },
        { linkedinId: "example-person-001" },
        { fullName: "Example Person", company: { domain: "example.com" } },
        { firstName: "Example", lastName: "Person" },
    ];
    for (const body of accepted) {
        await assertInputAccepted({
            unit,
            input: { body },
            mode: "replay",
            fixture,
        });
    }
});

Deno.test({
    // a person id that cannot exist: a miss, which LeadIQ does not charge
    name: `${ID} live (gated on LEADIQ_CREDENTIALS_API_KEY; a miss, free)`,
    ignore: liveSkip("leadiq"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { body: { personId: "monid-live-test-no-such-person" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        // shape, not amounts: an empty 200 must not pass as a miss
        assertEquals((result.output as Record<string, Json>).found, false);
        assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
    },
});
