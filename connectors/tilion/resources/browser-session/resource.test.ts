import { assertAlmostEquals, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    type Fixture,
    loadFixture,
    loadResource,
    testResourceUnit,
} from "@shared/testing";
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

/** created_at and closed_at of the captured session (unix seconds). */
const CREATED_AT = 1796626755.4034765;
const CLOSED_AT = 1796626840.8700397;

Deno.test("tilion resource: the browser-time meter counts seconds to closed_at, no rounding (85.47 s = 0.356 credit, not a started minute)", async () => {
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
    // 15 credits ($0.03) per 3600 s; the old started-minute meter billed
    // 2 minutes (0.5 credit) for these 85.47 s
    assertEquals(reading.consumes.amount, (CLOSED_AT - CREATED_AT) * 15 / 3600);
});

Deno.test("tilion resource: a live session meters to the window end in seconds (224 s = 0.933 credit), fraction kept", async () => {
    const resource = await loadResource({
        unit: await testResourceUnit("tilion/browser-session"),
        mode: "replay",
        fixture: await fixture("resource-ops"),
    });
    const reading = await resource.reconcileUsage("browser-time", ROW, {
        startIso: "2026-12-07T06:59:15.403Z",
        endIso: "2026-12-07T07:02:59.403Z",
    });
    // 07:02:59.403 is 1796626755 + 224.403
    assertAlmostEquals(
        reading.consumes.amount,
        (1796626755 + 224.403 - CREATED_AT) * 15 / 3600,
        1e-8,
    );
});

Deno.test("tilion resource: the status and connect views read live", async () => {
    const resource = await loadResource({
        unit: await testResourceUnit("tilion/browser-session"),
        mode: "replay",
        fixture: await fixture("resource-views"),
    });
    const status = await resource.view("status", ROW) as Record<string, Json>;
    assertEquals(status.state, "ready");
    // `owner` names Monid's Tilion account: never passed on
    assertEquals("owner" in status, false);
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

Deno.test("tilion resource: egress meters bill per tier from the status record (premium 60 MiB = 146.484375 credits, datacenter 2 GiB = 100 credits) and answer 0 in a later period", async () => {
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
    // isp 10 MiB + residential 40 MiB + mobile 10 MiB at 2500 credits per GiB
    assertEquals(premium.consumes.amount, 60 / 1024 * 2500);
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

Deno.test("tilion resource: release reads the terminal record after the DELETE and returns it as settledUsage (isp counts as premium)", async () => {
    const resource = await loadResource({
        unit: await testResourceUnit("tilion/browser-session"),
        mode: "replay",
        fixture: await fixture("synthetic-release-settled"),
    });
    assertEquals(await resource.release(ROW), {
        released: true,
        settledUsage: {
            "browser-time": {
                credit: "default",
                amount: (CLOSED_AT - CREATED_AT) * 15 / 3600,
            },
            // isp 10 MiB + residential 40 MiB + mobile 10 MiB
            "egress-premium": { credit: "default", amount: 60 / 1024 * 2500 },
            // 1 GiB at 50 credits per GiB
            "egress-datacenter": { credit: "default", amount: 50 },
        },
    });
});

type Answer = Fixture["calls"][number]["res"];
/** synthetic-release-read-first with some answers replaced. Its first read
 *  gets a Date header here: fixture files do not record that header. */
const releaseWith = async (
    swap: { before?: Answer; del?: Answer; after?: Answer },
) => {
    const chain = structuredClone(
        await fixture("synthetic-release-read-first"),
    );
    chain.calls[0].res = swap.before ?? {
        ...chain.calls[0].res,
        headers: { date: "Mon, 07 Dec 2026 07:29:15 GMT" },
    };
    chain.calls[1].res = swap.del ?? chain.calls[1].res;
    chain.calls[2].res = swap.after ?? chain.calls[2].res;
    const resource = await loadResource({
        unit: await testResourceUnit("tilion/browser-session"),
        mode: "replay",
        fixture: chain,
    });
    return await resource.release(ROW);
};
const NO_RECORD: Answer = {
    status: 404,
    body: { detail: "No such session" },
};
const settled = (seconds: number, premiumMiB: number) => ({
    released: true as const,
    settledUsage: {
        "browser-time": { credit: "default", amount: seconds * 15 / 3600 },
        "egress-premium": {
            credit: "default",
            amount: premiumMiB / 1024 * 2500,
        },
        "egress-datacenter": { credit: "default", amount: 0 },
    },
});

Deno.test("tilion resource: release settles from the closed record, and from the read before the DELETE when that record is missing or incomplete (30 min + 1 GiB residential = $5.015, not $0)", async () => {
    const calls = (await fixture("synthetic-release-read-first")).calls;
    const live = calls[0].res.body as Record<string, Json>;
    const closed = calls[2].res.body as Record<string, Json>;
    // the closed record wins: it has the last 2 seconds and 1 MiB
    assertEquals(
        await releaseWith({}),
        settled(1796628556.9 - CREATED_AT, 1025),
    );
    // 07:29:15 GMT, the first answer's Date header, is 1796628555
    const fromFirstRead = settled(1796628555 - CREATED_AT, 1024);
    assertEquals(await releaseWith({ after: NO_RECORD }), fromFirstRead);
    assertEquals(
        await releaseWith({
            after: {
                status: 200,
                body: { ...closed, egress_bytes_by_tier: null },
            },
        }),
        fromFirstRead,
    );
    // no closed_at after the DELETE: not a final record
    assertEquals(
        await releaseWith({
            after: { status: 200, body: { ...live, state: "closing" } },
        }),
        fromFirstRead,
    );
    // a session that ended on its own: closed_at is the end, not Date
    assertEquals(
        await releaseWith({ before: calls[2].res, after: NO_RECORD }),
        settled(1796628556.9 - CREATED_AT, 1025),
    );
});

Deno.test("tilion resource: release dates the read before the DELETE from any month's Date header", async () => {
    const live = (await fixture("synthetic-release-read-first")).calls[0].res
        .body as Record<string, Json>;
    for (
        const date of [
            "Thu, 31 Dec 2026 23:59:59 GMT",
            "Fri, 01 Jan 2027 00:00:00 GMT",
            "Tue, 29 Feb 2028 12:30:45 GMT",
            "Wed, 01 Mar 2028 00:00:01 GMT",
        ]
    ) {
        const end = Date.parse(date) / 1000;
        assertEquals(
            await releaseWith({
                before: {
                    status: 200,
                    headers: { date },
                    body: { ...live, created_at: end - 60 },
                },
                after: NO_RECORD,
            }),
            settled(60, 1024),
            date,
        );
    }
});

Deno.test("tilion resource: release with no usable reading on either side still releases; a DELETE 404 is already gone", async () => {
    const calls = (await fixture("synthetic-release-read-first")).calls;
    const live = calls[0].res.body as Record<string, Json>;
    const down: Answer = { status: 503, body: { detail: "unavailable" } };
    for (
        const swap of [
            { before: down, after: NO_RECORD },
            { before: down, after: { status: 200, body: live } },
            // no Date header: no end to price browser time to
            { before: { status: 200, body: live }, after: NO_RECORD },
            { before: NO_RECORD, del: NO_RECORD, after: NO_RECORD },
        ]
    ) {
        assertEquals(await releaseWith(swap), { released: true });
    }
});

Deno.test("tilion resource: a state outside the known six THROWS in verify and refresh", async () => {
    const live = (await fixture("synthetic-release-read-first")).calls[0];
    for (const op of ["verify", "refresh"] as const) {
        const resource = await loadResource({
            unit: await testResourceUnit("tilion/browser-session"),
            mode: "replay",
            fixture: {
                name: "unknown-state",
                description: "a live record with a state Tilion does not list",
                calls: [{
                    ...live,
                    res: {
                        status: 200,
                        body: {
                            ...(live.res.body as Record<string, Json>),
                            state: "migrating",
                        },
                    },
                }],
            },
        });
        await assertRejects(
            () => resource[op](ROW),
            Error,
            "unknown state: migrating",
        );
    }
});

Deno.test("tilion resource: release without a complete record and without a first read (404 after the DELETE, cleanup still writing, no read left) still releases, with no reading", async () => {
    for (
        const name of [
            "synthetic-release-record-gone",
            "synthetic-release-cleanup-pending",
            // the status read after the DELETE finds no recorded call: the
            // read fails, the teardown that already happened stands
            "resource-ops",
        ]
    ) {
        const resource = await loadResource({
            unit: await testResourceUnit("tilion/browser-session"),
            mode: "replay",
            fixture: await fixture(name),
        });
        if (name === "resource-ops") await resource.verify(ROW);
        assertEquals(await resource.release(ROW), { released: true }, name);
    }
});

Deno.test("tilion resource: a plain-string 410 (worker unreachable) THROWS in verify, refresh and release; a browser_crashed 410 is gone", async () => {
    const load = async (name: string) =>
        loadResource({
            unit: await testResourceUnit("tilion/browser-session"),
            mode: "replay",
            fixture: await fixture(name),
        });
    await assertRejects(
        async () => (await load("synthetic-410-unreachable")).verify(ROW),
        Error,
        "HTTP 410",
    );
    await assertRejects(
        async () => (await load("synthetic-410-unreachable")).refresh(ROW),
        Error,
        "HTTP 410",
    );
    await assertRejects(
        async () =>
            (await load("synthetic-release-410-unreachable")).release(ROW),
        Error,
        "HTTP 410",
    );
    assertEquals(await (await load("synthetic-410-crashed")).verify(ROW), {
        active: false,
        inactiveReason: "http_410",
    });
    assertEquals(await (await load("synthetic-410-crashed")).refresh(ROW), {
        active: false,
    });
    assertEquals(
        await (await load("synthetic-release-410-crashed")).release(ROW),
        { released: true },
    );
});

Deno.test("tilion resource: a 404 verifies and refreshes inactive; a 5xx THROWS in verify and release (retriable, never a verdict)", async () => {
    const load = async (name: string) =>
        loadResource({
            unit: await testResourceUnit("tilion/browser-session"),
            mode: "replay",
            fixture: await fixture(name),
        });
    assertEquals(await (await load("synthetic-resource-gone")).verify(ROW), {
        active: false,
        inactiveReason: "http_404",
    });
    assertEquals(await (await load("synthetic-resource-gone")).refresh(ROW), {
        active: false,
    });
    await assertRejects(
        async () => (await load("synthetic-5xx")).verify(ROW),
        Error,
        "HTTP 503",
    );
    await assertRejects(
        async () => (await load("synthetic-release-5xx")).release(ROW),
        Error,
        "HTTP 503",
    );
});
