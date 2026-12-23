import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { OwnedResource } from "@shared/core";
import { loadFixture, loadResource, testResourceUnit } from "@shared/testing";

/**
 * ticketdesk/inbox resource ops through the COMPILED doc, driven in order
 * on one loaded resource (chains consume sequentially).
 */

const HERE = fromFileUrl(new URL("../../", import.meta.url));
const fixture = (name: string) => loadFixture(`${HERE}fixtures/${name}.json`);

const ROW: OwnedResource = {
    resource: "ticketdesk/inbox",
    externalId: "7",
    data: {
        email: "acme-support@e.ticketdesk.ai",
        name: "Acme Support",
        externalRefs: { agent: "11" },
    },
};

Deno.test("ticketdesk resource: verify, refresh, then release (inbox + agent; agent 404 tolerated)", async () => {
    const resource = await loadResource({
        unit: await testResourceUnit("ticketdesk/inbox"),
        mode: "replay",
        fixture: await fixture("synthetic-resource-ops"),
    });
    assertEquals(await resource.verify(ROW), { active: true });
    assertEquals(await resource.refresh(ROW), {
        active: true,
        patch: {
            email: "acme-support@e.ticketdesk.ai",
            name: "Acme Help",
            externalRefs: { agent: "11" },
        },
    });
    assertEquals(await resource.release(ROW), { released: true });
});

Deno.test("ticketdesk resource: an inbox deleted upstream is inactive", async () => {
    const resource = await loadResource({
        unit: await testResourceUnit("ticketdesk/inbox"),
        mode: "replay",
        fixture: await fixture("synthetic-resource-gone"),
    });
    assertEquals(await resource.verify(ROW), {
        active: false,
        inactiveReason: "http_404",
    });
    assertEquals(await resource.refresh(ROW), { active: false });
});
