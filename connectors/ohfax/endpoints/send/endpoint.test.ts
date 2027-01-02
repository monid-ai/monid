import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { directTransport, Engine } from "@monid/connector-engine";
import {
    estimateEndpoint,
    type Fixture,
    liveSkip,
    loadEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "ohfax#send";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const body = {
    to: "512-555-0123",
    document_url: "https://example.com/document.pdf",
};

/** Runs `#send` against a server that answers the fixture's responses in
 *  order, with `faults` replacing the first answers to the send. */
async function runWithFaults(fixture: Fixture, faults: (Response | Error)[]) {
    const sends: { key: string | null; auth: string | null; body: unknown }[] =
        [];
    const answers = fixture.calls.map((call) => call.res);
    const engine = new Engine({
        sleep: () => Promise.resolve(),
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (input, init) => {
                if (String(input).endsWith("/api/v1/faxes")) {
                    const headers = new Headers(init?.headers);
                    sends.push({
                        key: headers.get("idempotency-key"),
                        auth: headers.get("authorization"),
                        body: JSON.parse(String(init?.body)),
                    });
                    const fault = faults.shift();
                    if (fault instanceof Error) return Promise.reject(fault);
                    if (fault) return Promise.resolve(fault);
                }
                const next = answers.shift()!;
                return Promise.resolve(
                    Response.json(next.body, { status: next.status }),
                );
            },
        }),
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    return { result: await loaded.run({ body }), sends };
}

Deno.test(`${ID} happy: $2.00 once delivered`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${chains}send-delivered.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { CALL: 1 },
    });
    assertEquals(
        Object.keys(result.output as Record<string, unknown>).sort(),
        [
            "attempts",
            "completed_at",
            "id",
            "pages",
            "status",
            "submitted_at",
            "to",
        ],
    );
    assertEquals((result.output as { status: string }).status, "delivered");
});

Deno.test(`${ID} undelivered: an error with the reason, free`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${chains}send-failed.json`),
    });
    assertEquals(result.isProviderError, true);
    assertEquals(result.httpStatus, 422);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        code: "fax_initial_communication_timeout",
        message: "Someone or something answered, but it wasn’t a fax " +
            "machine. Check that the number is a fax line.",
    });
});

Deno.test(`${ID} rejected quote: ends before anything is sent`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { ...body, to: "+44 20 7946 0958" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}quote-rejected.json`),
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} account error: says nothing about the shared key`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${chains}send-unauthorized.json`),
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.output, {
        code: "provider_unavailable",
        message: "Oh Fax is unavailable. Try again later.",
    });
});

Deno.test(`${ID} lost answer: the same send is repeated under one key`, async () => {
    const { result, sends } = await runWithFaults(
        await loadFixture(`${chains}send-delivered.json`),
        [
            new TypeError("connection reset"),
            new Response("upstream error", { status: 502 }),
            Response.json(
                { error: { code: "idempotent_request_in_flight" } },
                { status: 409 },
            ),
        ],
    );
    assertEquals(sends.length, 4);
    assert(sends[0].key);
    assertEquals(sends[0].auth, "Bearer test-key");
    assertEquals(sends[0].body, { quote_id: "qt_8c913zvaa3fghght" });
    for (const send of sends) assertEquals(send, sends[0]);
    assertEquals(result.usage.credits, { default: 2 });
});

Deno.test(`${ID} stop: a fax in progress is left unresolved`, async () => {
    const loaded = await loadEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${chains}send-delivered.json`),
    });
    const run = { runId: "run-1" };
    const started = await loaded.start({ body }, run);
    assert(started.kind === "RUNNING");
    const sent = await loaded.poll({ body }, started.state, run);
    assert(sent.kind === "RUNNING");
    assertEquals(sent.state.externalRunId, "fax_zr198dgtq647k1hp");
    const stopped = await loaded.stop({ body }, sent.state, run);
    assertEquals(stopped.kind, "UNRESOLVED");
});

Deno.test(`${ID} estimate and schema gate`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(await estimateEndpoint(unit, { body }), {
        credits: { default: 2 },
        evidence: { CALL: 1 },
    });
    await assertRejects(
        () => estimateEndpoint(unit, { body: { ...body, pages: 3 } }),
        Error,
        "INVALID_INPUT",
    );
});

/** Sends a real fax and costs $2.00, so it also needs a number to fax. */
const liveTo = Deno.env.get("OHFAX_LIVE_TO");
Deno.test({
    name: `${ID} live (gated on OHFAX_API_KEY and OHFAX_LIVE_TO)`,
    ignore: liveSkip("ohfax") || !liveTo,
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: {
                    to: liveTo!,
                    document_url: "https://www.irs.gov/pub/irs-pdf/fw9.pdf",
                },
            },
            mode: "live",
        });
        assertEquals(result.isProviderError, false);
        assertEquals((result.output as { status: string }).status, "delivered");
    },
});
