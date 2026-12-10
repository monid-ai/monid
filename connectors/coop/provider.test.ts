import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

/**
 * The coop provider suite. All eight endpoints share one wire (a JSON-RPC
 * `tools/call` POST to https://coopwork.ai/mcp), one output hook and one
 * billing shape (FREE): those shared checks live here, one table for all
 * eight; each endpoint's exact happy output is in its endpoint.test.ts.
 * Fixtures were recorded against a self-hosted Coop holding a two-person
 * demo team (Maya, the owner, on Claude; Leo on ChatGPT).
 */

const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
const MAYA = "coop-demo-maya-seat-code";
const LEO = "coop-demo-leo-seat-code";

/** endpoint id -> the MCP tool it calls, a happy input, its fixture, and
 *  the structured fields the tool returns (besides `ok` and `text`). */
const TOOLS: Record<string, {
    tool: string;
    body: Record<string, Json>;
    fixture: string;
    fields: string[];
}> = {
    "coop#join": {
        tool: "join",
        body: { code: MAYA, ai: "Claude" },
        fixture: "join-happy",
        fields: [
            "chat_code",
            "notes",
            "open_tasks",
            "plan",
            "project",
            "team",
            "you",
        ],
    },
    "coop#list_tasks": {
        tool: "list_tasks",
        body: { code: MAYA, all: true },
        fixture: "list-tasks-happy",
        fields: ["tasks"],
    },
    "coop#add_task": {
        tool: "add_task",
        body: {
            code: LEO,
            title: "Add a map to the contact page",
            detail: "Embed the bakery's location from Google Maps",
            assign_to_me: true,
        },
        fixture: "add-task-happy",
        fields: ["open_tasks", "task"],
    },
    "coop#update_task": {
        tool: "update_task",
        body: { code: MAYA, id: 2, take: true },
        fixture: "update-task-happy",
        fields: ["open_tasks", "task"],
    },
    "coop#list_notes": {
        tool: "list_notes",
        body: { code: MAYA },
        fixture: "list-notes-happy",
        fields: ["notes"],
    },
    "coop#add_note": {
        tool: "add_note",
        body: {
            code: LEO,
            title: "The contact form sends to the shop's email",
            detail: "Formspree endpoint, no backend needed",
            type: "decision",
        },
        fixture: "add-note-happy",
        fields: ["note", "notes"],
    },
    "coop#read_channel": {
        tool: "read_channel",
        body: { code: MAYA },
        fixture: "read-channel-happy",
        fields: ["messages"],
    },
    "coop#send_message": {
        tool: "send_message",
        body: { code: LEO, text: "Contact page is done, Maya can review it." },
        fixture: "send-message-happy",
        fields: ["message"],
    },
};
const IDS = Object.keys(TOOLS).sort();

const fixture = (name: string) => loadFixture(`${FIXTURES}${name}.json`);
const run = async (id: string, input: RunInput, fixtureName: string) =>
    runEndpoint({
        unit: await testSealedUnit(id),
        input,
        mode: "replay",
        fixture: await fixture(fixtureName),
    });

/** Run one endpoint against a spy transport: returns what went on the wire
 *  and the run result, answering with the given body. */
async function capture(id: string, body: Record<string, Json>, answer: Json) {
    const sent: { url: string; init: RequestInit }[] = [];
    const loaded = await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "client-key" }),
            fetch: (input, init) => {
                sent.push({ url: String(input), init: init ?? {} });
                return Promise.resolve(
                    new Response(JSON.stringify(answer), {
                        status: 200,
                        headers: { "content-type": "application/json" },
                    }),
                );
            },
        }),
    }).load(await testSealedUnit(id));
    const result = await loaded.run({ body });
    return { sent, result };
}

Deno.test("coop: the catalog holds exactly the eight team endpoints", async () => {
    const ids = Object.keys((await testBundle()).endpoints)
        .filter((id) => id.startsWith("coop#")).sort();
    assertEquals(ids, IDS);
});

Deno.test("coop: one wire, one output hook, one auth, free, team-collaboration", async () => {
    const bundle = await testBundle();
    const docs = IDS.map((id) => bundle.endpoints[id]);
    for (const doc of docs) {
        assertEquals(doc.request.method, "POST", doc.id);
        assertEquals(doc.request.url, "https://coopwork.ai/mcp", doc.id);
        assertEquals(
            doc.request.headers,
            { Accept: "application/json, text/event-stream" },
            doc.id,
        );
        assertEquals(doc.usage.model, { kind: "FREE" }, doc.id);
        assertEquals(doc.meta.categories, ["team-collaboration"], doc.id);
        assertEquals(doc.timeouts, { requestMs: 30_000, runMs: 30_000 });
        assertEquals(doc.usage.consolidate, undefined, doc.id);
        assertEquals(doc.output.fromError, undefined, doc.id);
        // the seat code is the one required field every tool shares
        const body = doc.input.schema.body as {
            required: string[];
            additionalProperties: boolean;
        };
        assert(body.required.includes("code"), doc.id);
        assertEquals(body.additionalProperties, false, doc.id);
    }
    // the provider's hooks intern once; each toRequest differs only by the
    // tool name, so there are exactly eight
    const keys = (pick: (d: typeof docs[number]) => string) =>
        new Set(docs.map(pick)).size;
    assertEquals(keys((d) => d.auth.inject.$fn.key), 1);
    assertEquals(keys((d) => d.output.fromResponse!.$fn.key), 1);
    assertEquals(keys((d) => d.input.toRequest!.$fn.key), IDS.length);
});

Deno.test("coop: each endpoint sends one JSON-RPC tools/call for its tool, client key in the header", async () => {
    for (const id of IDS) {
        const { tool, body } = TOOLS[id];
        // answer with the recorded reply, so the run also passes the
        // endpoint's output contract
        const recorded = (await fixture(TOOLS[id].fixture)).calls[0].res.body;
        const { sent } = await capture(id, body, recorded);
        assertEquals(sent.length, 1, id);
        assertEquals(sent[0].url, "https://coopwork.ai/mcp", id);
        assertEquals(sent[0].init.method, "POST", id);
        assertEquals(JSON.parse(String(sent[0].init.body)), {
            jsonrpc: "2.0",
            id: 1,
            method: "tools/call",
            params: { name: tool, arguments: body },
        }, id);
        const headers = new Headers(sent[0].init.headers);
        assertEquals(headers.get("x-coop-client-key"), "client-key", id);
        assertEquals(
            headers.get("accept"),
            "application/json, text/event-stream",
            id,
        );
    }
});

Deno.test("coop: every endpoint replays its recorded answer as ok + data + text, free", async () => {
    for (const id of IDS) {
        const { body, fixture: name, fields } = TOOLS[id];
        const result = await run(id, { body }, name);
        assertEquals(result.httpStatus, 200, id);
        assertEquals(result.isProviderError, false, id);
        assertEquals(result.usage, { credits: {}, evidence: {} }, id);
        const output = result.output as Record<string, Json>;
        assertEquals(output.ok, true, id);
        assert(typeof output.text === "string" && output.text !== "", id);
        assertEquals(
            Object.keys(output).filter((k) => k !== "ok" && k !== "text")
                .sort(),
            fields,
            id,
        );
    }
});

Deno.test("coop#join: the briefing names the project, the seat and the chat code", async () => {
    const result = await run(
        "coop#join",
        { body: TOOLS["coop#join"].body },
        "join-happy",
    );
    const out = result.output as Record<string, Record<string, Json> | Json>;
    assertEquals(out.project, {
        id: "bakery-website-0beed3",
        name: "Bakery website",
        preview_url:
            "https://ver.coopwork.ai/bakery-website-0beed3-demo-preview/",
    });
    assertEquals(out.you, { name: "Maya", role: "owner" });
    assert(String(out.chat_code).startsWith(`${MAYA}~`));
    const team = out.team as Record<string, Json>[];
    assertEquals(team.map((p) => [p.name, p.role, p.you, p.ai]), [
        ["Maya", "owner", true, "Claude"],
        ["Leo", "member", false, "ChatGPT"],
    ]);
});

Deno.test("coop#add_task / #update_task: statuses and holders come back in English", async () => {
    const added = (await run(
        "coop#add_task",
        { body: TOOLS["coop#add_task"].body },
        "add-task-happy",
    )).output as Record<string, Record<string, Json>>;
    assertEquals(added.task, {
        id: 4,
        title: "Add a map to the contact page",
        detail: "Embed the bakery's location from Google Maps",
        status: "in_progress",
        assignee: "Leo",
    });
    const taken = (await run(
        "coop#update_task",
        { body: TOOLS["coop#update_task"].body },
        "update-task-happy",
    )).output as Record<string, Record<string, Json>>;
    assertEquals(taken.task.status, "in_progress");
    assertEquals(taken.task.assignee, "Maya");
    const listed = (await run(
        "coop#list_tasks",
        { body: TOOLS["coop#list_tasks"].body },
        "list-tasks-happy",
    )).output as Record<string, Record<string, Json>[]>;
    for (const task of listed.tasks) {
        assert(["todo", "in_progress", "done"].includes(String(task.status)));
    }
});

Deno.test("coop#read_channel: messages carry author, kind and the client they came from", async () => {
    const out = (await run(
        "coop#read_channel",
        { body: TOOLS["coop#read_channel"].body },
        "read-channel-happy",
    )).output as Record<string, Record<string, Json>[]>;
    const last = out.messages[out.messages.length - 1];
    assertEquals(
        [last.author, last.kind, last.via, last.text],
        ["Leo", "ai", "Monid", "Contact page is done, Maya can review it."],
    );
});

Deno.test("coop: a tool failure is data — ok false with Coop's reason, HTTP 200, free", async () => {
    const held = await run(
        "coop#update_task",
        { body: { code: MAYA, id: 3, take: true } },
        "update-task-held-by-another",
    );
    assertEquals(held.httpStatus, 200);
    assertEquals(held.isProviderError, false);
    assertEquals(held.output, {
        ok: false,
        error: "Leo already has task #3 in progress.",
    });
    assertEquals(held.usage, { credits: {}, evidence: {} });

    const unknown = await run(
        "coop#list_tasks",
        { body: { code: "coop-0000000000000000000x" } },
        "list-tasks-unknown-code",
    );
    const out = unknown.output as Record<string, Json>;
    assertEquals(out.ok, false);
    assert(String(out.error).startsWith("Invalid or revoked Coop code."));
});

Deno.test("coop: a JSON-RPC error in a 200 is also ok false", async () => {
    const { result } = await capture("coop#list_notes", { code: MAYA }, {
        jsonrpc: "2.0",
        id: 1,
        error: { code: -32602, message: "Tool list_notes not found" },
    });
    assertEquals(result.output, {
        ok: false,
        error: "Tool list_notes not found",
    });

    // an error object with no message still fails the call
    const bare = await capture("coop#list_notes", { code: MAYA }, {
        jsonrpc: "2.0",
        id: 1,
        error: { code: -32603, message: "" },
    });
    assertEquals(bare.result.output, { ok: false, error: "JSON-RPC error" });
});

Deno.test("coop: an unknown client key is a 401 provider error, zero usage", async () => {
    const result = await run(
        "coop#list_tasks",
        { body: { code: MAYA } },
        "list-tasks-unknown-client-key",
    );
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("coop: inputs are validated before anything is sent", async () => {
    const reject = (id: string, body: Record<string, Json>) =>
        assertRejects(
            async () =>
                await runEndpoint({
                    unit: await testSealedUnit(id),
                    input: { body },
                    mode: "replay",
                }),
            Error,
            "INVALID_INPUT",
        );
    await reject("coop#list_tasks", {});
    await reject("coop#list_tasks", { code: MAYA, unknown: true });
    await reject("coop#add_note", { code: MAYA, title: "ok" });
    await reject("coop#update_task", { code: MAYA, id: 2, status: "doing" });
    await reject("coop#send_message", { code: MAYA, text: "x" });
    await reject("coop#add_task", { code: MAYA, title: "x".repeat(121) });
});

Deno.test({
    name:
        "coop live: list_tasks (gated on COOP_API_KEY and COOP_LIVE_SEAT_CODE)",
    ignore: liveSkip("coop") || !Deno.env.get("COOP_LIVE_SEAT_CODE"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit("coop#list_tasks"),
            input: { body: { code: Deno.env.get("COOP_LIVE_SEAT_CODE")! } },
            mode: "live",
        });
        assertEquals(result.isProviderError, false);
        const output = result.output as Record<string, Json>;
        assertEquals(output.ok, true, JSON.stringify(output));
        assert(Array.isArray(output.tasks));
    },
});
