import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "since#packages/{ecosystem}/{name}";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const input = { pathParams: { ecosystem: "npm", name: "dotenv" } };

Deno.test(`${ID} happy (recorded 2026-12-06): FREE settle, versions with sources`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}package-ok.json`);
    const result = await runEndpoint({ unit, input, mode: "replay", fixture });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
    const pkg = (result.output as Record<string, unknown>).package as Record<
        string,
        unknown
    >;
    assertEquals([pkg.ecosystem, pkg.name], ["npm", "dotenv"]);
    assert(typeof pkg.total === "number");
});

Deno.test(`${ID} not listed (recorded 404): provider error, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { pathParams: { ecosystem: "npm", name: "left-pad" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}package-not-listed.json`),
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} schema gate: rejects an unknown registry`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}package-ok.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { pathParams: { ecosystem: "cpan", name: "dotenv" } },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test({
    name: `${ID} live (gated on SINCE_API_KEY)`,
    ignore: liveSkip("since"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({ unit, input, mode: "live" });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, { credits: {}, evidence: {} });
        // shape, not amounts: totals and versions move with every release
        const pkg = (result.output as Record<string, unknown>)
            .package as Record<string, unknown>;
        assertEquals([pkg.ecosystem, pkg.name], ["npm", "dotenv"]);
        assert(Array.isArray(pkg.releases), "releases array present");
    },
});
