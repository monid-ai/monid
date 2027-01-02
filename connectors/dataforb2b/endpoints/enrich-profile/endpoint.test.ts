import { assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "dataforb2b#enrich/profile";
const PROFILE = "prof_synthetic0001";
const EVERYTHING = {
    profile_identifier: PROFILE,
    enrich_profile: true,
    enrich_work_email: true,
    enrich_personal_email: true,
    enrich_phone: true,
};

/** The all-found exchange, with some body fields replaced. */
const enrich = async (changes: Record<string, Json> = {}) => {
    const fixture = await loadFixture(
        `${chains}synthetic-enrich-profile.json`,
    );
    const res = fixture.calls[0].res as { body: Record<string, Json> };
    res.body = { ...res.body, ...changes };
    const { credits_used: _, ...payload } = res.body;
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: EVERYTHING },
        mode: "replay",
        fixture,
    });
    return { result, payload };
};

Deno.test("dataforb2b#enrich/profile: every item found bills records AND contact credits", async () => {
    const { result, payload } = await enrich();
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // the receipt says 2 (records alone); 0.03 + 0.15 is on no receipt
    assertEquals(result.usage, {
        credits: { records: 2, contact_usd: 0.18 },
        evidence: { profile: 1, work_email: 1, personal_email: 1, phone: 1 },
    });
    assertEquals(result.output, payload);
});

Deno.test("dataforb2b#enrich/profile: misses are not counted, and the receipt bills", async () => {
    // 2.5 is off the card on purpose: it proves the receipt is what bills
    const { result } = await enrich({
        personal_email: null,
        phone: null,
        credits_used: 2.5,
    });
    assertEquals(result.usage, {
        credits: { records: 2.5 },
        evidence: { profile: 1, work_email: 1 },
        mismatch: { derived: { records: 2 } },
    });
});

Deno.test("dataforb2b#enrich/profile: a phone alone draws on contact credits only", async () => {
    const { result } = await enrich({
        profile: null,
        work_email: null,
        personal_email: null,
        credits_used: 0,
    });
    assertEquals(result.usage, {
        credits: { contact_usd: 0.15 },
        evidence: { phone: 1 },
    });
});

Deno.test("dataforb2b#enrich/profile: 404 is data, zero usage", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: {
                profile_identifier: "no-such-person",
                enrich_profile: true,
            },
        },
        mode: "replay",
        fixture: await loadFixture(`${chains}enrich-not-found.json`),
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("dataforb2b#enrich/profile: estimate sums the requested items at the card", async () => {
    const unit = await testSealedUnit(ID);
    const all = await estimateEndpoint(unit, {
        body: { ...EVERYTHING, enrich_github: true },
    });
    assertEquals(all.credits, { records: 2, contact_usd: 0.18 });
    // GitHub alone implies the profile and is otherwise free
    const github = await estimateEndpoint(unit, {
        body: { profile_identifier: PROFILE, enrich_github: true },
    });
    assertEquals(github.credits, { records: 1 });
    const email = await estimateEndpoint(unit, {
        body: {
            profile_identifier: PROFILE,
            enrich_work_email: true,
            company_domain: "example.com",
        },
    });
    assertEquals(email.credits, { records: 1 });
});

Deno.test("dataforb2b#enrich/profile: at least one enrich_* flag must be true", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${chains}synthetic-enrich-profile.json`,
    );
    const rejected: Json[] = [
        { profile_identifier: PROFILE },
        { profile_identifier: PROFILE, enrich_profile: false },
        { profile_identifier: "", enrich_profile: true },
        { enrich_profile: true },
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

Deno.test({
    name: "dataforb2b#enrich/profile live (gated on DATAFORB2B_API_KEY)",
    ignore: liveSkip("dataforb2b"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: {
                body: {
                    profile_identifier: "williamhgates",
                    enrich_profile: true,
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(typeof result.usage.credits.records, "number");
    },
});
