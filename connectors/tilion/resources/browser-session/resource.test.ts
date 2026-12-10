import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import { loadFixture, loadResource, testResourceUnit } from "@shared/testing";
import { OWNED, SESSION_ID } from "../../test-support.ts";

/**
 * tilion/browser-session ops through the COMPILED doc. Chains are the
 * captured 2026-12-07 status records (live, then terminal) consumed in
 * order on one loaded resource.
 */
const HERE = fromFileUrl(new URL("../../", import.meta.url));
const fixture = (name: string) => loadFixture(`${HERE}fixtures/${name}.json`);
const ROW = OWNED[0];

Deno.test("tilion resource: verify (live, active) then release (204)", async () => {
    const resource = await loadResource({
        unit: await testResourceUnit("tilion/browser-session"),
        mode: "replay",
        fixture: await fixture("resource-ops"),
    });
    assertEquals(await resource.verify(ROW), { active: true });
    assertEquals(await resource.release(ROW), { released: true });
});

Deno.test("tilion resource: an ended session verifies inactive with the vendor's reason; refresh says gone-ish", async () => {
    const resource = await loadResource({
        unit: await testResourceUnit("tilion/browser-session"),
        mode: "replay",
        fixture: await fixture("resource-ended"),
    });
    assertEquals(await resource.verify(ROW), {
        active: false,
        inactiveReason: "closed",
    });
    const refreshed = await resource.refresh(ROW);
    assertEquals(refreshed.active, false);
    const patch = refreshed.patch as Record<string, Json>;
    assertEquals(patch.session_id, SESSION_ID);
    assertEquals(patch.region, "us");
    // the terminal record has no exit_tier or persona: both carry forward
    assertEquals(patch.exit_tier, "datacenter");
    assertEquals(patch.persona, "tenant-314e5055eb398f3f9fd71446");
});

Deno.test("tilion resource: the browser-time meter counts started minutes to closed_at (85.5 s = 2 minutes = 0.5 credit = $0.001)", async () => {
    const resource = await loadResource({
        unit: await testResourceUnit("tilion/browser-session"),
        mode: "replay",
        fixture: await fixture("resource-ended"),
    });
    const reading = await resource.reconcileUsage("browser-time", ROW, {
        startIso: "2026-12-07T06:59:15.403Z",
        endIso: "2026-12-07T08:00:00.000Z",
    });
    assertEquals(reading.consumes.credit, "default");
    assertEquals(reading.consumes.amount, 0.5);
});

Deno.test("tilion resource: a live session meters to the window end (3 minutes 44 s = 4 minutes = 1 credit)", async () => {
    const resource = await loadResource({
        unit: await testResourceUnit("tilion/browser-session"),
        mode: "replay",
        fixture: await fixture("resource-ops"),
    });
    const reading = await resource.reconcileUsage("browser-time", ROW, {
        startIso: "2026-12-07T06:59:15.403Z",
        endIso: "2026-12-07T07:02:59.403Z",
    });
    assertEquals(reading.consumes.amount, 1);
});

Deno.test("tilion resource: the status and connect views read live", async () => {
    const resource = await loadResource({
        unit: await testResourceUnit("tilion/browser-session"),
        mode: "replay",
        fixture: await fixture("resource-views"),
    });
    const status = await resource.view("status", ROW) as Record<string, Json>;
    assertEquals(status.state, "ready");
    const connect = await resource.view("connect", ROW) as Record<string, Json>;
    assertEquals(connect.protocol, "raw_cdp");
    assertEquals(typeof connect.connect_url, "string");
});

Deno.test("tilion resource: a meter read on an aged-out record THROWS instead of billing zero", async () => {
    const resource = await loadResource({
        unit: await testResourceUnit("tilion/browser-session"),
        mode: "replay",
        fixture: await fixture("synthetic-resource-gone"),
    });
    await assertRejects(
        () =>
            resource.reconcileUsage("browser-time", ROW, {
                startIso: "2026-12-07T06:59:15.403Z",
                endIso: "2026-12-07T08:00:00.000Z",
            }),
        Error,
        "HTTP 404",
    );
});

Deno.test("tilion resource: egress meters bill per tier from the status record (premium 50 MiB = 122.0703125 credits, datacenter 2 GiB = 100 credits) and answer 0 in a later period", async () => {
    const resource = await loadResource({
        unit: await testResourceUnit("tilion/browser-session"),
        mode: "replay",
        fixture: await fixture("resource-egress"),
    });
    const window = {
        startIso: "2026-12-07T06:59:15.403Z",
        endIso: "2026-12-07T08:00:00.000Z",
    };
    const premium = await resource.reconcileUsage(
        "egress-premium",
        ROW,
        window,
    );
    assertEquals(premium.consumes.credit, "default");
    // residential 40 MiB + mobile 10 MiB at 2500 credits per GiB
    assertEquals(premium.consumes.amount, 50 / 1024 * 2500);
    const datacenter = await resource.reconcileUsage(
        "egress-datacenter",
        ROW,
        window,
    );
    // 2 GiB at 50 credits per GiB
    assertEquals(datacenter.consumes.amount, 100);
    // period 2 (a window a week after creation) must not bill the
    // lifetime bytes again
    const later = await resource.reconcileUsage("egress-premium", ROW, {
        startIso: "2026-12-14T06:59:15.403Z",
        endIso: "2026-12-14T08:00:00.000Z",
    });
    assertEquals(later.consumes.amount, 0);
});

Deno.test("tilion resource: an egress read while the terminal figures are still null THROWS instead of billing zero", async () => {
    const resource = await loadResource({
        unit: await testResourceUnit("tilion/browser-session"),
        mode: "replay",
        fixture: await fixture("resource-egress-pending"),
    });
    await assertRejects(
        () =>
            resource.reconcileUsage("egress-premium", ROW, {
                startIso: "2026-12-07T06:59:15.403Z",
                endIso: "2026-12-07T08:00:00.000Z",
            }),
        Error,
        "settle late",
    );
});

Deno.test("tilion resource: an egress read on an aged-out record THROWS instead of billing zero", async () => {
    const resource = await loadResource({
        unit: await testResourceUnit("tilion/browser-session"),
        mode: "replay",
        fixture: await fixture("synthetic-resource-gone"),
    });
    await assertRejects(
        () =>
            resource.reconcileUsage("egress-datacenter", ROW, {
                startIso: "2026-12-07T06:59:15.403Z",
                endIso: "2026-12-07T08:00:00.000Z",
            }),
        Error,
        "HTTP 404",
    );
});
