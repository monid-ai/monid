import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, OwnedResource } from "@shared/core";
import {
    loadFixture,
    loadResource,
    runEndpoint,
    testResourceUnit,
    testSealedUnit,
} from "@shared/testing";

/**
 * THE text-use suite. Chains were recorded against a local Text Use test
 * server with a fake WhatsApp gateway (synthetic people and messages), then
 * their ids replaced with example values. Ownership is the fixture's story:
 * `resources` seeds the reader; a foreign link_id proves the uniform 404
 * with ZERO upstream calls (no fixture given).
 */

const HERE = fromFileUrl(new URL("./", import.meta.url));
const fixture = (name: string) => loadFixture(`${HERE}fixtures/${name}.json`);

const READ_ONLY = "tu_link_EXAMPLElinkREADonly0000000000001";
const REPLY = "tu_link_EXAMPLElinkREPLYsend000000000002";
const FOREIGN = "tu_link_EXAMPLElinkFOREIGN00000000000009";
const row = (externalId: string, canSend: boolean): OwnedResource => ({
    resource: "text-use/whatsapp-link",
    externalId,
    data: { platform: "whatsapp", canSend },
    syncedAt: "2026-12-06T00:00:00.000Z",
});
const OWNED: OwnedResource[] = [row(READ_ONLY, false), row(REPLY, true)];

const PER_PERSON = [
    "link",
    "updates",
    "ack",
    "chats",
    "messages",
    "search",
    "contacts",
    "send",
    "react",
    "mark-read",
];

// ---------------------------------------------------------------------------
// connect → connect-status: the person approves, the link is provisioned
// ---------------------------------------------------------------------------

Deno.test("text-use connect: a link to show the person, free", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("text-use#connect"),
        input: { body: { agent_name: "Research Assistant" } },
        mode: "replay",
        fixture: await fixture("connect-happy"),
    });
    assertEquals(result.httpStatus, 201);
    assertEquals(result.usage.credits, {});
    const out = result.output as Record<string, Json>;
    assert(String(out.connect_url).startsWith("https://app.text-use.com/c/"));
    assert(String(out.connect_id).startsWith("tu_dc_"));
});

Deno.test("text-use connect-status: pending is a 409 as data — nothing provisioned, nothing billed", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("text-use#connect-status"),
        input: { body: { connect_id: "tu_dc_example1" + "x".repeat(24) } },
        mode: "replay",
        fixture: await fixture("connect-status-pending"),
    });
    assertEquals(result.httpStatus, 409);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage.credits, {});
    assertEquals(result.resources?.provisions ?? [], []);
    assertEquals(
        (result.output as { error: { code: string } }).error.code,
        "authorization_pending",
    );
});

Deno.test("text-use connect-status: approval provisions the whatsapp-link (link_id as externalId, link_ref as identifier)", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("text-use#connect-status"),
        input: { body: { connect_id: "tu_dc_example1" + "x".repeat(24) } },
        mode: "replay",
        fixture: await fixture("connect-status-approved"),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, {});
    const seed = result.resources?.provisions?.[0];
    assert(seed !== undefined, "expected a provision seed");
    assertEquals(seed.resource, "text-use/whatsapp-link");
    assertEquals(seed.externalId, READ_ONLY);
    assertEquals(seed.identifier, "key_example1");
    assertEquals(seed.data, {
        platform: "whatsapp",
        canSend: false,
        expiresAt: (result.output as Record<string, string>).expires_at,
    });
});

Deno.test("text-use connect-status: malformed connect_id never leaves the engine", async () => {
    const unit = await testSealedUnit("text-use#connect-status");
    for (
        const body of [{}, { connect_id: "nope" }, { connect_id: 5 }] as Json[]
    ) {
        await assertRejects(
            () => runEndpoint({ unit, input: { body }, mode: "replay" }),
            Error,
            "INVALID_INPUT",
        );
    }
});

// ---------------------------------------------------------------------------
// per-person endpoints: bound to the link, gated, billed per call
// ---------------------------------------------------------------------------

Deno.test("text-use: every per-person endpoint BINDS link_id (uses), disconnect RELEASES it", async () => {
    for (const name of PER_PERSON) {
        const doc = (await testSealedUnit(`text-use#${name}`))
            .doc as unknown as {
                resources?: { uses?: { id: string; key?: string }[] };
            };
        assertEquals(
            doc.resources?.uses?.[0]?.id,
            "text-use/whatsapp-link",
            name,
        );
        assertEquals(doc.resources?.uses?.[0]?.key, "$.body.link_id", name);
    }
    const d = (await testSealedUnit("text-use#disconnect")).doc as unknown as {
        resources?: { releases?: { id: string; key?: string }[] };
    };
    assertEquals(d.resources?.releases?.[0]?.key, "$.body.link_id");
});

Deno.test("text-use: a foreign or unknown link_id is the uniform 404 from the pre-gate, zero upstream calls", async () => {
    const inputs: Record<string, Record<string, Json>> = {
        link: {},
        updates: {},
        ack: { cursor: "cMQ" },
        chats: {},
        messages: { chat_id: "chat_example1" },
        search: { q: "dinner" },
        contacts: { q: "mom" },
        send: { chat_id: "chat_example1", text: "hi", idempotency_key: "k5" },
        react: { message_id: "msg_example1", emoji: "👍" },
        "mark-read": { chat_id: "chat_example1" },
    };
    for (const name of PER_PERSON) {
        const result = await runEndpoint({
            unit: await testSealedUnit(`text-use#${name}`),
            input: { body: { link_id: FOREIGN, ...inputs[name] } },
            mode: "replay",
            // no fixture: any upstream call fails the test
            resources: OWNED,
        });
        assertEquals(result.httpStatus, 404, name);
        assertEquals(result.usage.credits, {}, name);
    }
});

Deno.test("text-use reads: chats, messages, search, contacts at $0.001; updates $0.00005 per event; link and ack free", async () => {
    const cases: [string, Record<string, Json>, string, number][] = [
        ["chats", {}, "chats-happy", 0.001],
        [
            "messages",
            { chat_id: "chat_example1", limit: 5 },
            "messages-happy",
            0.001,
        ],
        ["search", { q: "Dinner" }, "search-happy", 0.001],
        ["contacts", { q: "Mom" }, "contacts-happy", 0.001],
        ["updates", {}, "updates-happy", 0.00005],
        ["updates", {}, "updates-empty", 0],
        ["link", {}, "link-happy", 0],
        ["ack", { cursor: "cMQ" }, "ack-happy", 0],
    ];
    for (const [name, body, fx, price] of cases) {
        const result = await runEndpoint({
            unit: await testSealedUnit(`text-use#${name}`),
            input: { body: { link_id: READ_ONLY, ...body } },
            mode: "replay",
            fixture: await fixture(fx),
            resources: OWNED,
        });
        assertEquals(result.httpStatus, 200, name);
        assertEquals(
            result.usage.credits,
            price ? { default: price } : {},
            name,
        );
    }
});

Deno.test("text-use chats: the person's chats pass through", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("text-use#chats"),
        input: { body: { link_id: READ_ONLY } },
        mode: "replay",
        fixture: await fixture("chats-happy"),
        resources: OWNED,
    });
    const chats = (result.output as { chats: { title: string }[] }).chats;
    assertEquals(chats.map((c) => c.title).sort(), ["Dentist", "Mom"]);
});

Deno.test("text-use send: a read-and-reply link queues the message, $0.10", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("text-use#send"),
        input: {
            body: {
                link_id: REPLY,
                chat_id: "chat_example1",
                text: "On my way",
                idempotency_key: "k1",
            },
        },
        mode: "replay",
        fixture: await fixture("send-happy"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 202);
    assertEquals(result.usage.credits, { default: 0.1 });
    assertEquals(
        (result.output as { message: { status: string } }).message.status,
        "queued",
    );
});

Deno.test("text-use send: a read-only link's 403 is data, zero usage", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("text-use#send"),
        input: {
            body: {
                link_id: READ_ONLY,
                chat_id: "chat_example1",
                text: "hi",
                idempotency_key: "k2",
            },
        },
        mode: "replay",
        fixture: await fixture("send-read-only"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 403);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage.credits, {});
});

Deno.test("text-use send: strict input — exactly the documented fields, sane sizes", async () => {
    const unit = await testSealedUnit("text-use#send");
    const base = {
        link_id: REPLY,
        chat_id: "chat_example1",
        idempotency_key: "k3",
    };
    for (
        const body of [
            { ...base },
            { ...base, text: "" },
            { ...base, text: "x".repeat(4097) },
            { ...base, text: "hi", attachments: [] },
            { ...base, text: "hi", to: "+15551234567" },
            { ...base, text: "hi", to: { handle: "+1555", extra: 1 } },
            { link_id: REPLY, chat_id: "chat_example1", text: "no key" },
            {
                link_id: "tu_agent_notalink",
                chat_id: "c",
                text: "hi",
                idempotency_key: "k4",
            },
        ] as Json[]
    ) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { body },
                    mode: "replay",
                    resources: OWNED,
                }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
});

Deno.test("text-use: a removed or expired link answers 404 as data, zero usage", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("text-use#link"),
        input: { body: { link_id: READ_ONLY } },
        mode: "replay",
        fixture: await fixture("link-removed"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.usage.credits, {});
});

Deno.test("text-use disconnect: a local ack that marks the release — no upstream call in the run", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("text-use#disconnect"),
        input: { body: { link_id: REPLY } },
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 202);
    assertEquals(result.usage.credits, {});
    assertEquals(result.resources?.releases, [{
        resource: "text-use/whatsapp-link",
        externalId: REPLY,
    }]);
});

// ---------------------------------------------------------------------------
// the resource lifecycle
// ---------------------------------------------------------------------------

Deno.test("text-use/whatsapp-link verify: alive → active with its expiry; removed (404) → inactive", async () => {
    const unit = await testResourceUnit("text-use/whatsapp-link");
    const alive = await loadResource({
        unit,
        mode: "replay",
        fixture: await fixture("resource-verify-active"),
    });
    const v = await alive.verify(row(READ_ONLY, false));
    assertEquals(v.active, true);
    const removed = await loadResource({
        unit,
        mode: "replay",
        fixture: await fixture("resource-verify-removed"),
    });
    assertEquals((await removed.verify(row(READ_ONLY, false))).active, false);
});

Deno.test("text-use/whatsapp-link release: disconnects, and an already-gone link (404) concludes too", async () => {
    const res = await loadResource({
        unit: await testResourceUnit("text-use/whatsapp-link"),
        mode: "replay",
        fixture: await fixture("resource-release"),
    });
    assertEquals((await res.release(row(REPLY, true))).released, true);
    assertEquals((await res.release(row(REPLY, true))).released, true);
});

Deno.test("text-use/whatsapp-link refresh: re-reads what the link may do", async () => {
    const res = await loadResource({
        unit: await testResourceUnit("text-use/whatsapp-link"),
        mode: "replay",
        fixture: await fixture("resource-refresh"),
    });
    const r = await res.refresh(
        row("tu_link_EXAMPLElinkREPLYother00000000003", false),
    );
    assertEquals(r.active, true);
    assertEquals(
        (r as { patch?: Record<string, Json> }).patch?.canSend,
        true,
    );
});

Deno.test("text-use/whatsapp-link: $4 a month per linked person, from approval", async () => {
    const doc = (await testResourceUnit("text-use/whatsapp-link"))
        .doc as unknown as {
            usage: {
                period: { unit: string; count: number; anchor: string };
                lines: Record<string, { consumes: Json }>;
            };
        };
    assertEquals(doc.usage.period, {
        unit: "MONTH",
        count: 1,
        anchor: "CREATION_TIME",
    });
    assertEquals(doc.usage.lines.rent.consumes, {
        credit: "default",
        amount: 4,
    });
});
