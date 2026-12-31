import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { directTransport, Engine } from "@monid/connector-engine";
import type { Json, OwnedResource, RunInput } from "@shared/core";
import {
    type Fixture,
    fixtureReader,
    liveSkip,
    loadFixture,
    replayFetch,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

/** Shared by the KookaBox replay tests: one box, and the workspace's row. */
const fixtures = fromFileUrl(new URL("./fixtures/", import.meta.url));
export const ID = "a1b2c3d4e5f6";
export const PROGRAM = "prg_a60e3c4446aa";
export const OWNED: OwnedResource = {
    resource: "kookabox/box",
    externalId: ID,
    data: { created_at: 1798472393 },
};
export const pathParams = { box_id: ID };
export const FREE = { credits: {}, evidence: {} };

/** A replay run. Unlike the shared one, it also checks the body that is sent
 *  against the fixture's, when that has one. */
export const run = async (
    endpoint: string,
    input: RunInput,
    fixture?: string | Fixture,
    resources: OwnedResource[] = [OWNED],
) => {
    const unit = await testSealedUnit("kookabox#" + endpoint);
    if (fixture === undefined) {
        return await runEndpoint({ unit, input, mode: "replay", resources });
    }
    const chain = typeof fixture === "string" ? await load(fixture) : fixture;
    const replay = replayFetch(chain, {
        "request.origin": new URL(unit.doc.request.url).origin,
    });
    const bodies: [actual: Json, expected: Json][] = [];
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (url, init) => {
                const expected = chain.calls[bodies.length]?.req.body;
                const sent = init?.body ? JSON.parse(String(init.body)) : null;
                bodies.push([sent, expected ?? sent]);
                return replay(url, init);
            },
        }),
        resources: fixtureReader(resources),
        scopeKey: "test-scope",
    });
    const result = await (await engine.load(unit)).run(input);
    assertEquals(bodies.length, chain.calls.length);
    for (const [actual, expected] of bodies) assertEquals(actual, expected);
    return result;
};

export const load = (name: string) => loadFixture(`${fixtures}${name}.json`);

export const answer = (
    method: string,
    path: string,
    status: number,
    body: Json,
    sent?: Json,
): Fixture => ({
    name: "inline",
    calls: [{
        req: {
            method,
            url: "{{request.origin}}/v1" + path,
            ...(sent === undefined ? {} : { body: sent }),
        },
        res: { status, body },
    }],
} as Fixture);

/** KookaBox refuses: its own words come through, and nothing is billed. */
export const assertProviderError = async (
    endpoint: string,
    input: RunInput,
    method: string,
    path: string,
) => {
    const error = { code: "conflict", message: "Not now." };
    const result = await run(
        endpoint,
        input,
        answer(method, path, 409, { error }),
    );
    assertEquals(result.httpStatus, 409);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, FREE);
    assertEquals(result.output, {
        error: "conflict",
        message: "Not now.",
        raw: { error },
    });
};

/** A 200 that failed on the way has no exit code: never an answer. */
export const assertLateFailure = async (endpoint: string, input: RunInput) => {
    const error = { code: "upstream_error", message: "SECRET account fact" };
    const failure = await assertRejects(
        () =>
            run(
                endpoint,
                input,
                answer("POST", `/boxes/${ID}/exec`, 200, { error }),
            ),
        Error,
        "kookabox did not finish",
    );
    assert(!failure.message.includes("SECRET"));
};

/** A box of another workspace is a 404, and nothing is sent. */
export const assertGated = async (endpoint: string, input: RunInput) => {
    const result = await run(endpoint, input, undefined, []);
    assertEquals(result.httpStatus, 404);
    assertEquals(result.usage, FREE);
};

/** Refused before the wire. */
export const assertInvalid = async (endpoint: string, input: RunInput) => {
    await assertRejects(() => run(endpoint, input), Error, "INVALID_INPUT");
};

/** Against the real API, for a box that isn't there. Spends nothing. */
export const liveMissingBox = (endpoint: string, input: RunInput) => {
    const box_id = "000000000000";
    Deno.test({
        name: `kookabox#${endpoint} live: a box that isn't there`,
        ignore: liveSkip("kookabox"),
        fn: async () => {
            const result = await runEndpoint({
                unit: await testSealedUnit("kookabox#" + endpoint),
                input: {
                    ...input,
                    pathParams: { ...input.pathParams, box_id },
                },
                mode: "live",
                resources: [{ ...OWNED, externalId: box_id }],
            });
            assertEquals(result.httpStatus, 404);
            assertEquals(result.isProviderError, true);
            const { error, message } = result.output as Record<string, Json>;
            assert(typeof error === "string" && typeof message === "string");
        },
    });
};
