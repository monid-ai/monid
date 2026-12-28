import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { OwnedResource } from "@shared/core";
import { loadFixture, loadResource, testResourceUnit } from "@shared/testing";

const fixtures = fromFileUrl(new URL("../../fixtures/", import.meta.url));

const ROW: OwnedResource = {
    resource: "phron/sandbox",
    externalId: "sbx-1",
    data: { name: "demo", vcpus: 2, memoryGib: 4 },
};
const WINDOW = {
    startIso: "2026-12-01T00:00:00Z",
    endIso: "2026-12-02T00:00:00Z",
};

const load = async (fixture: string) =>
    await loadResource({
        unit: await testResourceUnit("phron/sandbox"),
        mode: "replay",
        fixture: await loadFixture(`${fixtures}synthetic-${fixture}.json`),
    });

Deno.test("phron sandbox: verify, meter and release", async () => {
    const resource = await load("resource-ops");
    assertEquals(await resource.verify(ROW), { active: true });
    const reading = await resource.reconcileUsage("sandbox", ROW, WINDOW);
    assertEquals(reading.consumes, { credit: "default", amount: 0.0031 });
    assertEquals(await resource.release(ROW), { released: true });
});

Deno.test("phron sandbox: gone is inactive and released; an unreadable meter throws", async () => {
    const resource = await load("resource-gone");
    assertEquals(await resource.verify(ROW), {
        active: false,
        inactiveReason: "SANDBOX_STATE_DELETED",
    });
    assertEquals(await resource.verify(ROW), {
        active: false,
        inactiveReason: "not_found",
    });
    assertEquals(await resource.release(ROW), { released: true });
    // a failed read and a missing cost never settle 0
    await assertRejects(() => resource.reconcileUsage("sandbox", ROW, WINDOW));
    await assertRejects(() => resource.reconcileUsage("sandbox", ROW, WINDOW));
});
