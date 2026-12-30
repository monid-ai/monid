import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    type Fixture,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { presented } from "../../test-data.ts";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const ID = "fiber#person/contact-lite";
const fixture = (name: string) => loadFixture(`${fixturesDir}${name}.json`);
const withResponse = (
    f: Fixture,
    res: { status: number; body: Json },
): Fixture => ({ ...f, calls: [{ ...f.calls[0], res }] });
const LINKEDIN = { mode: "linkedin", linkedinIdentifier: "williamhgates" };
const ALL: RunInput = {
    body: {
        input: LINKEDIN,
        enrichmentType: {
            getWorkEmails: true,
            getPersonalEmails: true,
            getPhoneNumbers: true,
        },
    },
};
const email = (type: string, emailAddress: string) => ({
    emailAddress,
    type,
    validationStatus: "valid",
    deliverabilityScore: 95,
    isCatchAll: false,
});

Deno.test(`${ID} default enrichmentType: work emails draw one email credit`, async () => {
    const workEmail = await fixture("work-email");
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { input: LINKEDIN } },
        mode: "replay",
        fixture: workEmail,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { email: 1, phone: 0 },
    });
    // the recorded contact data, minus the receipt and advice
    assertEquals(result.output, presented(workEmail.calls[0].res.body));
});

Deno.test(`${ID} every kind asked and found: 2 email types + 1 phone`, async () => {
    const allFound = await fixture("all-found");
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: ALL,
        mode: "replay",
        fixture: allFound,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 4 },
        evidence: { email: 2, phone: 1 },
    });
    // every recorded email and phone, minus the receipt and advice
    assertEquals(result.output, presented(allFound.calls[0].res.body));
});

Deno.test(`${ID} a kind not asked for is never counted, even when returned`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: {
                input: LINKEDIN,
                enrichmentType: {
                    getWorkEmails: false,
                    getPhoneNumbers: true,
                },
            },
        },
        mode: "replay",
        fixture: withResponse(await fixture("all-found"), {
            status: 200,
            body: {
                output: {
                    profile: {
                        emails: [email("work", "user@example.com")],
                        phoneNumbers: [{ phoneNumber: "+15550000000" }],
                        unmatchedWorkEmails: [],
                    },
                },
                chargeInfo: { method: "charged-now", creditsCharged: 2 },
            },
        }),
    });
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { email: 0, phone: 1 },
    });
});

Deno.test(`${ID} an empty address or number is not a find`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: ALL,
        mode: "replay",
        fixture: withResponse(await fixture("all-found"), {
            status: 200,
            body: {
                output: {
                    profile: {
                        emails: [
                            email("work", "user@example.com"),
                            email("personal", " "),
                        ],
                        phoneNumbers: [{ phoneNumber: "" }],
                        unmatchedWorkEmails: [],
                    },
                },
                chargeInfo: { method: "charged-now", creditsCharged: 1 },
            },
        }),
    });
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { email: 1, phone: 0 },
    });
});

Deno.test(`${ID} nothing found: 200 with nothing found draws nothing`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: {
                input: {
                    mode: "name-domain",
                    fullName: "Jane Placeholder",
                    companyDomain: "example.com",
                },
            },
        },
        mode: "replay",
        fixture: await fixture("synthetic-miss"),
    });
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: {},
        evidence: { email: 0, phone: 0 },
    });
});

Deno.test(`${ID} out of credits (402): neutral, zero usage, no balance or URL`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { input: LINKEDIN } },
        mode: "replay",
        fixture: await fixture("synthetic-provider-error"),
    });
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        code: "provider_unavailable",
        message: "Service temporarily unavailable. Retry later.",
    });
});

Deno.test(`${ID} claim wins: a per-org price below the card settles at the receipt`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: ALL,
        mode: "replay",
        fixture: await fixture("synthetic-claim-mismatch"),
    });
    assertEquals(result.usage, {
        credits: { default: 3 },
        evidence: { email: 2, phone: 1 },
        mismatch: { derived: { default: 4 } },
    });
});

Deno.test(`${ID} estimate: defaults hold one work-email charge`, async () => {
    const usage = await estimateEndpoint(await testSealedUnit(ID), {
        body: { input: LINKEDIN },
    });
    assertEquals(usage, {
        credits: { default: 1 },
        evidence: { email: 1, phone: 0 },
    });
});

Deno.test(`${ID} estimate: every type requested holds 2 emails + 1 phone`, async () => {
    const usage = await estimateEndpoint(await testSealedUnit(ID), ALL);
    assertEquals(usage, {
        credits: { default: 4 },
        evidence: { email: 2, phone: 1 },
    });
});

Deno.test(`${ID} estimate: phone only holds no email charge`, async () => {
    const usage = await estimateEndpoint(await testSealedUnit(ID), {
        body: {
            input: LINKEDIN,
            enrichmentType: { getWorkEmails: false, getPhoneNumbers: true },
        },
    });
    assertEquals(usage, {
        credits: { default: 2 },
        evidence: { email: 0, phone: 1 },
    });
});

Deno.test(`${ID} input gate: name-domain without a domain is rejected before the wire`, async () => {
    await assertRejects(
        async () =>
            await runEndpoint({
                unit: await testSealedUnit(ID),
                input: {
                    body: {
                        input: {
                            mode: "name-domain",
                            fullName: "Jane Placeholder",
                        },
                    },
                },
                mode: "replay",
            }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test(`${ID} input gate: patience stops at MEDIUM, so the call stays synchronous`, async () => {
    for (const patience of ["HIGH", "VERY_HIGH", "MAXIMUM"]) {
        await assertRejects(
            async () =>
                await runEndpoint({
                    unit: await testSealedUnit(ID),
                    input: { body: { input: LINKEDIN, patience } },
                    mode: "replay",
                }),
            Error,
            "INVALID_INPUT",
        );
    }
    for (const patience of ["MINIMUM", "LOW", "MEDIUM", null]) {
        const usage = await estimateEndpoint(await testSealedUnit(ID), {
            body: { input: LINKEDIN, patience },
        });
        assertEquals(usage.evidence, { email: 1, phone: 0 });
    }
});

Deno.test(`${ID} input gate twin: Fiber's null fullName passes`, async () => {
    const usage = await estimateEndpoint(await testSealedUnit(ID), {
        body: { input: { ...LINKEDIN, fullName: null } },
    });
    assertEquals(usage, {
        credits: { default: 1 },
        evidence: { email: 1, phone: 0 },
    });
});

Deno.test({
    name: `${ID} live (gated on FIBER_API_KEY)`,
    ignore: liveSkip("fiber"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { input: LINKEDIN } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        // shape, not amounts: either list may be empty on a miss
        const profile = (result.output as {
            output?: { profile?: Record<string, unknown> };
        }).output?.profile;
        assert(profile, JSON.stringify(result.output));
        assert(Array.isArray(profile.emails));
        assert(Array.isArray(profile.phoneNumbers));
    },
});
