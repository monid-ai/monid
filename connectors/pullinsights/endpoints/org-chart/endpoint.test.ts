import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    loadEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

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
        unit: await testSealedUnit("pullinsights#company/org-chart"),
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

Deno.test("pullinsights#company/org-chart happy: flat price, internal fields removed", async () => {
    const result = await run("synthetic-happy");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 0.5 },
        evidence: { CALL: 1 },
    });
    const text = JSON.stringify(result.output);
    for (
        const key of ["sources", "graph", "continuation_token"]
    ) {
        assert(!text.includes(`"${key}"`), key);
    }
    for (const key of ["INTERNAL NOTE", "warnings", "backup", '"provider"']) {
        assert(!text.includes(key), key);
    }
    assert(text.includes('"person_id":"x1"'));
});

for (
    const [scenario, status, code] of [
        ["synthetic-no-data", 404, "no_data"],
        ["synthetic-job-failed", 502, "request_failed"],
        ["synthetic-submit-rejected", 402, "request_failed"],
    ] as const
) {
    Deno.test(`pullinsights#company/org-chart ${scenario}: zero usage`, async () => {
        const result = await run(scenario);
        assertEquals(result.httpStatus, status);
        assertEquals(result.usage, { credits: {}, evidence: {} });
        // our own wording only: nothing internal reaches the caller
        const { error } = result.output as {
            error: { code: string; message: string };
        };
        assertEquals(error.code, code);
        const text = JSON.stringify(result.output);
        assert(!/credits|deadline/i.test(text), text);
    });
}

Deno.test("pullinsights#company/org-chart rate limited: waits, then succeeds", async () => {
    const result = await run("synthetic-rate-limited");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 0.5 });
});

Deno.test("pullinsights#company/org-chart partial refund: billed what the vendor kept", async () => {
    const result = await run("synthetic-partial-refund");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 0.1 });
});

for (
    const [scenario, kind] of [
        ["synthetic-cancelled", "STOPPED_UNSETTLED"],
        ["synthetic-cancel-refused", "UNRESOLVED"],
        ["synthetic-cancel-unreachable", "UNRESOLVED"],
    ] as const
) {
    Deno.test(`pullinsights#company/org-chart ${scenario}: stop`, async () => {
        const loaded = await loadEndpoint({
            unit: await testSealedUnit("pullinsights#company/org-chart"),
            input: { body: { "domain": "example.com" } },
            mode: "replay",
            fixture: await loadFixture(`${fixturesDir}${scenario}.json`),
        });
        const input = { body: { "domain": "example.com" } };
        const started = await loaded.start(input);
        assert(started.kind === "RUNNING");
        const stopped = await loaded.stop(input, started.state);
        assertEquals(stopped.kind, kind);
        if (stopped.kind === "UNRESOLVED") {
            // whoever reconciles needs the vendor job id
            assertEquals(
                stopped.state.externalRunId,
                "00000000-0000-4000-8000-000000000001",
            );
        }
    });
}

Deno.test("pullinsights#company/org-chart poll refused: ends, bills nothing", async () => {
    const result = await run("synthetic-poll-refused");
    assertEquals(result.httpStatus, 404);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assert(!JSON.stringify(result.output).includes("INTERNAL NOTE"));
});
