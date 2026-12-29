import {
    assert,
    assertEquals,
    assertMatch,
    assertNotEquals,
} from "@std/assert";
import type { RunInput } from "@shared/core";
import { testSealedUnit } from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

/**
 * What goes on the wire, through the compiled units (replay never compares
 * request bodies): the reel's `type` and idempotency key, kept across a
 * resubmit, and the render body cleaned of the operator's saved keys and
 * media library.
 */

const BASE = "https://api.json2video.com";
const KEY = "j2v_TESTKEY0123456789";

type Sent = { method: string; url: string; body: unknown };
type Answer = { status: number; body: unknown } | "lost";

/** An engine whose fetch answers `responses` in order and records every
 *  request; `"lost"` is a request that fails in transit. */
const fake = (responses: Answer[]) => {
    const seen: Sent[] = [];
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: KEY }),
            fetch: (target, init) => {
                seen.push({
                    method: init?.method ?? "GET",
                    url: target instanceof Request
                        ? target.url
                        : String(target),
                    body: init?.body
                        ? JSON.parse(String(init.body))
                        : undefined,
                });
                const next = responses[seen.length - 1];
                if (next === undefined) {
                    return Promise.reject(
                        new Error(`unexpected request ${seen.length}`),
                    );
                }
                if (next === "lost") {
                    return Promise.reject(new TypeError("connection lost"));
                }
                return Promise.resolve(
                    new Response(JSON.stringify(next.body), {
                        status: next.status,
                        headers: { "content-type": "application/json" },
                    }),
                );
            },
        }),
        sleep: () => Promise.resolve(),
    });
    return { engine, seen };
};

const REEL_ACCEPTED: Answer = {
    status: 202,
    body: { success: true, reel: { id: "r_1", status: "running" } },
};
const IDEA = { idea: "Why octopuses are smarter than we think" };

/** Start the reels endpoint under `runId`; return what went out first. */
const reelSubmit = async (runId: string, input: RunInput = { body: IDEA }) => {
    const { engine, seen } = fake([REEL_ACCEPTED]);
    const loaded = await engine.load(
        await testSealedUnit("json2video#v2/reels"),
    );
    const result = await loaded.start(input, { runId });
    assert(result.kind === "RUNNING");
    assertEquals(result.state.externalRunId, "r_1");
    assertEquals(seen.length, 1);
    assertEquals(seen[0].method, "POST");
    assertEquals(seen[0].url, `${BASE}/v2/reels`);
    return seen[0].body as Record<string, unknown>;
};

Deno.test("json2video wire: a reel goes out as a photo reel keyed on the run", async () => {
    const runId = "6ea118a6-294e-4f88-827b-4a764eb97eda";
    const sent = await reelSubmit(runId);
    const key = sent.client_request_id as string;
    // the id, "-", and 16 hex characters of its hash
    assertMatch(key, /^6ea118a6-294e-4f88-827b-4a764eb97eda-[0-9a-f]{16}$/);
    assertEquals(sent, { ...IDEA, type: "photo", client_request_id: key });
    const script = ["An octopus has nine brains.", "One in each arm."];
    assertEquals(await reelSubmit(runId, { body: { script } }), {
        script,
        type: "photo",
        client_request_id: key,
    });
});

Deno.test("json2video wire: no two run ids share a reel key", async () => {
    const keyOf = async (runId: string) =>
        (await reelSubmit(runId)).client_request_id as string;
    // long ids with the same start
    const a = await keyOf("x".repeat(64) + "-a");
    const b = await keyOf("x".repeat(64) + "-b");
    assertEquals(a.length, 64);
    assertEquals(b.length, 64);
    assert(a.startsWith("x".repeat(47) + "-"));
    assertNotEquals(a, b);
    // a run whose id is another run's key gets a key of its own
    assertNotEquals(await keyOf(a), a);
});

Deno.test("json2video wire: a lost reel submit is sent again under the same key", async () => {
    const runId = "y".repeat(70);
    const { engine, seen } = fake(["lost", REEL_ACCEPTED]);
    const loaded = await engine.load(
        await testSealedUnit("json2video#v2/reels"),
    );
    const input = { body: IDEA };
    const first = await loaded.start(input, { runId });
    assert(first.kind === "RUNNING");
    assertEquals(first.state.stage, "submit");
    const found = await loaded.poll(input, first.state, { runId });
    assert(found.kind === "RUNNING");
    assertEquals(found.state.externalRunId, "r_1");
    assertEquals(seen.length, 2);
    assertEquals(seen[1].body, seen[0].body);
    assertEquals(
        (seen[0].body as Record<string, unknown>).client_request_id,
        (await reelSubmit(runId)).client_request_id,
    );
});

Deno.test("json2video wire: the render body keeps the operator's saved keys and media library out of reach", async () => {
    const { engine, seen } = fake([{
        status: 200,
        body: { success: true, project: "p1" },
    }]);
    const loaded = await engine.load(
        await testSealedUnit("json2video#v2/movies"),
    );
    const result = await loaded.start({
        body: {
            preload: [{
                id: "bg",
                type: "image",
                prompt: "a reef",
                connection: "my-fal",
                "save-to-media": true,
            }],
            elements: [{ type: "voice", text: "Intro" }],
            variables: { kind: "voice" },
            scenes: [{
                preload: [{
                    id: "music",
                    type: "audio",
                    prompt: "calm piano",
                    connection: "my-elevenlabs",
                    "save-to-media": true,
                }],
                elements: [
                    {
                        type: "voice",
                        text: "Hello",
                        connection: "my-elevenlabs",
                    },
                    { type: "image", prompt: "a cat", connection: "my-fal" },
                    { type: "text", text: "Hi", "save-to-media": true },
                    // a placeholder type may resolve to voice
                    { type: "{{kind}}", text: "Hidden voice" },
                ],
            }],
        },
    }, { runId: "run-1" });
    assert(result.kind === "RUNNING");
    assertEquals(result.state.externalRunId, "p1");
    assertEquals(seen.length, 1);
    assertEquals(seen[0].url, `${BASE}/v2/movies`);
    assertEquals(seen[0].body, {
        preload: [{
            id: "bg",
            type: "image",
            prompt: "a reef",
            connection: "none",
        }],
        elements: [{ type: "voice", text: "Intro", connection: "none" }],
        variables: { kind: "voice" },
        scenes: [{
            preload: [{
                id: "music",
                type: "audio",
                prompt: "calm piano",
                connection: "none",
            }],
            elements: [
                { type: "voice", text: "Hello", connection: "none" },
                { type: "image", prompt: "a cat", connection: "none" },
                { type: "text", text: "Hi" },
                {
                    type: "{{kind}}",
                    text: "Hidden voice",
                    connection: "none",
                },
            ],
        }],
    });
});
