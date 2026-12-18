import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("odile#business-card happy (captured 2026-12-08): skills listed, FREE settle", async () => {
    const unit = await testSealedUnit("odile#business-card");
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: { pathParams: { biz: "odile-labs" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
    const skills = (result.output as Record<string, unknown>).skills as {
        id: string;
    }[];
    assertEquals(skills.map((s) => s.id), [
        "take_message",
        "check_availability",
        "book",
        "book_first_available",
        "cancel_booking",
    ]);
});

Deno.test("odile#business-card unknown id (captured 2026-12-08): 404 is data, zero usage", async () => {
    const unit = await testSealedUnit("odile#business-card");
    const fixture = await loadFixture(`${fixturesDir}not-found.json`);
    const result = await runEndpoint({
        unit,
        input: { pathParams: { biz: "no-such-business-xyz" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("odile#business-card: an empty biz is rejected by the compiled schema; its near-twin passes", async () => {
    const unit = await testSealedUnit("odile#business-card");
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { pathParams: { biz: "" } },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    const ok = await runEndpoint({
        unit,
        input: { pathParams: { biz: "odile-labs" } },
        mode: "replay",
        fixture,
    });
    assertEquals(ok.httpStatus, 200);
});

Deno.test({
    name: "odile#business-card live (gated on ODILE credentials)",
    ignore: liveSkip("odile"),
    fn: async () => {
        const unit = await testSealedUnit("odile#business-card");
        const result = await runEndpoint({
            unit,
            input: { pathParams: { biz: "odile-labs" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assert(
            Array.isArray((result.output as Record<string, unknown>).skills),
            "skills array present",
        );
    },
});
