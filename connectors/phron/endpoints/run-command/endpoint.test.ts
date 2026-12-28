import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { OwnedResource } from "@shared/core";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

const ROW: OwnedResource = {
    resource: "phron/sandbox",
    externalId: "sbx-1",
    data: { name: "demo", vcpus: 2, memoryGib: 4 },
};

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
    assertEquals(result.usage.credits, {});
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
