import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
// answers every endpoint treats alike live once, at provider level
const sharedDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const shared = [
    "synthetic-no-data",
    "synthetic-job-failed",
    "synthetic-submit-rejected",
];
const run = async (scenario: string) =>
    runEndpoint({
        unit: await testSealedUnit("pullinsights#company/overview"),
        input: { body: { "domain": "example.com" } },
        mode: "replay",
        fixture: await loadFixture(
            `${
                shared.includes(scenario)
                    ? sharedDir
                    : fixturesDir
            }${scenario}.json`,
        ),
    });

Deno.test("pullinsights#company/overview happy: flat price, internal fields removed", async () => {
    const result = await run("synthetic-happy");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 0.2 },
        evidence: { CALL: 1 },
    });
    const text = JSON.stringify(result.output);
    for (
        const key of ["sources", "graph", "continuation_token"]
    ) {
        assert(!text.includes(`"${key}"`), key);
    }
});

for (
    const [scenario, status] of [
        ["synthetic-no-data", 404],
        ["synthetic-job-failed", 502],
        ["synthetic-submit-rejected", 402],
    ] as const
) {
    Deno.test(`pullinsights#company/overview ${scenario}: zero usage`, async () => {
        const result = await run(scenario);
        assertEquals(result.httpStatus, status);
        assertEquals(result.usage, { credits: {}, evidence: {} });
    });
}
