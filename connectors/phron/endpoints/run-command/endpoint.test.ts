import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { OwnedResource } from "@shared/core";
import {
    assertInputAccepted,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ROW: OwnedResource = {
    resource: "phron/sandbox",
    externalId: "sbx-1",
    data: { name: "demo", vcpus: 2, memoryGib: 4 },
};

const variables = (count: number) =>
    Object.fromEntries(Array.from({ length: count }, (_, i) => [`V${i}`, "1"]));

Deno.test("phron#run-command: the upstream answer passes through, no charge per call", async () => {
    const fixtures = fromFileUrl(new URL("../../fixtures/", import.meta.url));
    const result = await runEndpoint({
        unit: await testSealedUnit("phron#run-command"),
        input: { body: { "sandboxId": "sbx-1", "command": "uname -s" } },
        mode: "replay",
        fixture: await loadFixture(`${fixtures}synthetic-run-command.json`),
        resources: [ROW],
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.output, { "stdout": "Linux\n" });
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("phron#run-command: a Sandbox of another workspace is a 404, nothing sent", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("phron#run-command"),
        input: { body: { "sandboxId": "sbx-1", "command": "uname -s" } },
        // no fixture: an upstream call would fail the test
        mode: "replay",
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("phron#run-command: a refusal is data and costs nothing", async () => {
    const fixtures = fromFileUrl(new URL("../../fixtures/", import.meta.url));
    const result = await runEndpoint({
        unit: await testSealedUnit("phron#run-command"),
        input: {
            body: { sandboxId: "sbx-1", command: "true", env: variables(64) },
        },
        mode: "replay",
        fixture: await loadFixture(`${fixtures}synthetic-refused.json`),
        resources: [ROW],
    });
    assertEquals(result.httpStatus, 429);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("phron#run-command: the schema gate", async () => {
    const unit = await testSealedUnit("phron#run-command");
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: {
                    body: {
                        sandboxId: "sbx-1",
                        command: "true",
                        env: variables(65),
                    },
                },
                mode: "replay",
            }),
        Error,
        "INVALID_INPUT",
    );
    await assertInputAccepted({
        unit,
        input: {
            body: { sandboxId: "sbx-1", command: "true", env: variables(64) },
        },
        mode: "replay",
        resources: [ROW],
    });
});

Deno.test({
    name: "phron#run-command live (spends nothing)",
    ignore: liveSkip("phron", ["clientId", "clientSecret"]),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit("phron#run-command"),
            input: {
                body: {
                    sandboxId: "00000000-0000-0000-0000-000000000000",
                    command: "true",
                },
            },
            mode: "live",
            resources: [{
                ...ROW,
                externalId: "00000000-0000-0000-0000-000000000000",
            }],
        });
        assertEquals(result.isProviderError, true);
        assertEquals(result.usage, { credits: {}, evidence: {} });
    },
});
