import { assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const ID = "leadiq#v1/emails/verify";
const THREE = [
    "person1@example.com",
    "person1@example.com",
    "person2@example.com",
];

// NO live test on purpose: every verdict on this route is charged, and a
// live test must never spend the account's credits.

Deno.test(`${ID} happy (recorded): a repeated address is charged once`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const input = {
        body: { emails: ["user@example.com", "user@example.com"] },
    };
    const result = await runEndpoint({ unit, input, mode: "replay", fixture });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { email_verification: 1 },
        evidence: { RESULT: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} happy (synthetic): the bill is LeadIQ's own per-slot \`charged\``, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const input = { body: { emails: THREE } };
    const result = await runEndpoint({ unit, input, mode: "replay", fixture });
    assertEquals(result.httpStatus, 200);
    // three slots: a verdict (charged), its repeat (not charged again), an
    // address with no verdict (not charged)
    assertEquals(result.usage, {
        credits: { email_verification: 1 },
        evidence: { RESULT: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
    // the hold is one per slot — an upper bound when an address repeats
    assertEquals(await estimateEndpoint(unit, input), {
        credits: { email_verification: 3 },
        evidence: { RESULT: 3 },
    });
});

Deno.test(`${ID} provider error (synthetic 402): the batch is all-or-nothing, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-provider-error.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: { emails: ["person1@example.com"] } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 402);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} schema gate: 1-10 well-formed addresses`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const eleven = Array.from(
        { length: 11 },
        (_, i) => `person${i}@example.com`,
    );
    const rejected: Json[] = [
        {},
        { emails: [] },
        { emails: eleven },
        { emails: ["person@"] },
        { emails: "person1@example.com" },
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
});
