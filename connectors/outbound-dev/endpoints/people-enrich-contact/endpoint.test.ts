import {
    assert,
    assertAlmostEquals,
    assertEquals,
    assertRejects,
} from "@std/assert";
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

const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "outbound-dev#people/enrich/contact";
const ANA = { linkedinUrl: "https://www.linkedin.com/in/ana-ruiz-ops" };
const NONE = {
    email_found_package: 0,
    email_found_waterfall: 0,
    phone_found_package: 0,
    phone_found_waterfall: 0,
};

const run = async (fixture: string, body: Json) =>
    runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${chains}${fixture}`),
    });

Deno.test("outbound-dev#people/enrich/contact: an email from the package and a number from the waterfall settle $0.12", async () => {
    const result = await run("synthetic-enrich-contact-found.json", {
        ...ANA,
        providers: "waterfall",
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.12 },
        evidence: { ...NONE, email_found_package: 1, phone_found_waterfall: 1 },
    });
    // The whole answer but `personId`: one email and one number, unchanged.
    const fixture = await loadFixture(
        `${chains}synthetic-enrich-contact-found.json`,
    );
    const { personId, ...kept } = fixture.calls[0].res.body as Record<
        string,
        Json
    >;
    assert(personId !== undefined);
    assertEquals(result.output, kept);
});

Deno.test("outbound-dev#people/enrich/contact: only the value found is charged", async () => {
    const result = await run("synthetic-enrich-phone-found.json", ANA);
    assertEquals(result.usage, {
        credits: { default: 0.05 },
        evidence: { ...NONE, phone_found_package: 1 },
    });
});

Deno.test("outbound-dev#people/enrich/contact: a miss answers 200 and settles ZERO", async () => {
    const result = await run("synthetic-enrich-nothing-found.json", ANA);
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: NONE });
});

Deno.test("outbound-dev#people/enrich/contact: a balance that cannot cover the lookup is zero-billed data", async () => {
    const result = await run("synthetic-insufficient-balance.json", ANA);
    assertEquals(result.httpStatus, 402);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("outbound-dev#people/enrich/contact estimate: both found, at the package's prices or the waterfall's", async () => {
    const unit = await testSealedUnit(ID);
    const byDefault = await estimateEndpoint(unit, { body: ANA });
    assertEquals(byDefault.credits, { default: 0.07 });
    const waterfall = await estimateEndpoint(unit, {
        body: { ...ANA, providers: "waterfall" },
    });
    assertAlmostEquals(waterfall.credits.default ?? 0, 0.15);
});

Deno.test("outbound-dev#people/enrich/contact: the gate refuses a caller's own `find`, and passes a name with a company", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${chains}synthetic-enrich-nothing-found.json`,
    );
    const refused: Json[] = [
        { ...ANA, find: "email" },
        { firstName: "Ana" },
    ];
    for (const body of refused) {
        await assertRejects(
            () =>
                runEndpoint({ unit, input: { body }, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
        );
    }
    await assertInputAccepted({
        unit,
        input: { body: { firstName: "Ana", companyName: "Halden Freight" } },
        mode: "replay",
        fixture,
    });
});

Deno.test({
    name:
        "outbound-dev#people/enrich/contact live: a lookup answers with its emails and phones",
    ignore: liveSkip("outbound-dev"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: {
                    fullName: "Ana Ruiz",
                    companyDomain: "halden-freight.example",
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const output = result.output as Record<string, unknown>;
        assert(Array.isArray(output.emails));
        assert(Array.isArray(output.phones));
        // A person may have neither, but a value found is always listed.
        const found = output.found as Record<string, unknown>;
        if (found.email) assert(output.emails.length > 0);
        if (found.phone) assert(output.phones.length > 0);
    },
});
