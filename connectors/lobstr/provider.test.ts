import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    assembleUsage,
    type Bundle,
    type Json,
    type RunInput,
} from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

/**
 * THE lobstr test suite (fixture strategy v2, the apify posture): every
 * endpoint is generated from the lobstr.io catalog and shares ONE wire
 * surface (POST /v2/run) and ONE answer shape, so a few shared chains
 * (fixtures/*.json, recorded through lobstr.io) exercise all of them.
 * `{{request.url}}` binds each chain to the endpoint under test;
 * `test-inputs.json` (written by the scaffold from each contract's first
 * example) carries one schema-valid input per endpoint.
 */

const HERE = fromFileUrl(new URL("./", import.meta.url));
const INPUTS = JSON.parse(
    await Deno.readTextFile(`${HERE}test-inputs.json`),
) as Record<string, RunInput["body"]>;

const endpointIds = async (): Promise<string[]> =>
    Object.keys((await testBundle()).endpoints)
        .filter((id) => id.startsWith("lobstr#"))
        .sort();

const inputFor = (id: string): RunInput => {
    const body = INPUTS[id.split("#")[1]];
    assert(body !== undefined, `${id}: no test input in test-inputs.json`);
    return { body };
};

/** The catalog price the endpoint's card pins, in credits per page. */
const priceOf = (bundle: Bundle, id: string): number =>
    (bundle.endpoints[id].usage.model as { consumes: { amount: number } })
        .consumes.amount;

/** lobstr#google-maps/places/search → google_maps, places/search. */
const operationOf = (id: string) => {
    const [source, resource, verb] = id.split("#")[1].split("/");
    return {
        source: source.replaceAll("-", "_"),
        operation: `${resource}/${verb}`,
    };
};

const withClaim = async (name: string, credits: number) => {
    const fixture = await loadFixture(`${HERE}fixtures/${name}.json`);
    (fixture.calls[0].res.body as { cost: { credits: number } }).cost
        .credits = credits;
    return fixture;
};

Deno.test("lobstr: every endpoint settles a page at the vendor's claim, balance and cost stripped", async () => {
    const bundle = await testBundle();
    const ids = await endpointIds();
    assert(ids.length > 0, "no lobstr endpoint compiled");
    for (const id of ids) {
        const price = priceOf(bundle, id);
        // the chain's claim set to the card's price: the claim wins and
        // agrees with the derived fold, so no mismatch key settles
        const fixture = await withClaim("page", price);
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input: inputFor(id),
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200, id);
        assertEquals(result.isProviderError, false, id);
        assertEquals(result.usage, {
            credits: { default: price },
            evidence: { PAGE: 1 },
        }, id);
        const output = result.output as Record<string, Json>;
        assertEquals("balance" in output, false, `${id}: balance leaked`);
        assertEquals("cost" in output, false, `${id}: cost left`);
        assertEquals((output.results as Json[]).length, 2, id);
        assert(output.next !== null, `${id}: next must ride out`);
    }
});

Deno.test("lobstr: every endpoint sends its own operation, the caller's options and the key", async () => {
    const page = await loadFixture(`${HERE}fixtures/page.json`);
    for (const id of await endpointIds()) {
        let sent: { body: Record<string, Json>; auth: string | null } | null =
            null;
        const engine = new Engine({
            transport: directTransport({
                params: () => Promise.resolve({ apiKey: "test-key" }),
                fetch: (input, init) => {
                    assertEquals(String(input), "https://api.lobstr.io/v2/run");
                    assertEquals(init?.method, "POST");
                    sent = {
                        body: JSON.parse(String(init?.body)),
                        auth: new Headers(init?.headers).get("authorization"),
                    };
                    return Promise.resolve(
                        new Response(JSON.stringify(page.calls[0].res.body), {
                            status: 200,
                            headers: { "content-type": "application/json" },
                        }),
                    );
                },
            }),
        });
        const loaded = await engine.load(await testSealedUnit(id));
        const input = inputFor(id);
        await loaded.run(input);
        assert(sent !== null, `${id}: nothing sent`);
        const { body, auth } = sent as {
            body: Record<string, Json>;
            auth: string | null;
        };
        assertEquals(auth, "Bearer test-key", id);
        assertEquals(body, {
            ...operationOf(id),
            options: (input.body as { options: Json }).options,
        }, id);
    }
});

Deno.test("lobstr: an empty page is free (claim 0, no page counted)", async () => {
    const bundle = await testBundle();
    const fixture = await loadFixture(`${HERE}fixtures/empty-page.json`);
    for (const id of await endpointIds()) {
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input: inputFor(id),
            mode: "replay",
            fixture,
        });
        assertEquals(result.isProviderError, false, id);
        const model = bundle.endpoints[id].usage.model!;
        assertEquals(result.usage, assembleUsage(model, {}), id);
        const credits = Object.values(result.usage.credits)
            .reduce((sum, n) => sum + n, 0);
        assertEquals(credits, 0, `${id}: an empty page was billed`);
    }
});

Deno.test("lobstr: a one-record answer bills one page", async () => {
    const fixture = await loadFixture(`${HERE}fixtures/one-record.json`);
    const id = "lobstr#youtube/videos/get";
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: inputFor(id),
        mode: "replay",
        fixture,
    });
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { PAGE: 1 },
    });
    const output = result.output as Record<string, Json>;
    assertEquals(output.next, null);
    assertEquals("balance" in output, false);
});

Deno.test("lobstr: the vendor's claim wins over the card, the fold is the cross-check", async () => {
    const fixture = await withClaim("page", 3);
    const result = await runEndpoint({
        unit: await testSealedUnit("lobstr#google-maps/places/search"),
        input: inputFor("lobstr#google-maps/places/search"),
        mode: "replay",
        fixture,
    });
    assertEquals(result.usage, {
        credits: { default: 3 },
        evidence: { PAGE: 1 },
        mismatch: { derived: { default: 1 } },
    });
});

Deno.test("lobstr: a failed call is free and relayed as data", async () => {
    const fixture = await loadFixture(`${HERE}fixtures/provider-error.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit("lobstr#youtube/videos/get"),
        input: { body: { options: { video: "zzzzzzzzzz0" } } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "YouTube has no such video (removed, private, or never " +
            "one). Not charged. YouTube: This video is unavailable",
        code: "video_unavailable",
        retryable: false,
        raw: fixture.calls[0].res.body,
    });
});

Deno.test("lobstr: an account-level error never tells the caller our credits", async () => {
    const fixture = await loadFixture(
        `${HERE}fixtures/insufficient-credits.json`,
    );
    const id = "lobstr#google-maps/places/search";
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: inputFor(id),
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 402);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "lobstr.io could not run this call on the platform's " +
            "account; nothing was charged. Retry later.",
        code: "insufficient_credits",
        retryable: true,
    });
    assertEquals(JSON.stringify(result.output).includes("left"), false);
});

Deno.test("lobstr: the compiled schema gates the body before the wire", async () => {
    const run = async (id: string, body: Record<string, unknown>) =>
        runEndpoint({
            unit: await testSealedUnit(id),
            input: { body: body as Json },
            mode: "replay",
            // no fixture: any upstream call fails loudly
        });
    const search = "lobstr#google-maps/places/search";
    for (
        const bad of [
            {},
            { options: {} },
            { options: { query: "pizza", not_an_option: 1 } },
            { options: { query: "pizza", zoom: 99 } },
            { options: { query: "pizza", country: "USA" } },
            { options: { query: "pizza" }, source: "x" },
            { options: { query: "pizza" }, limit: 0 },
            { options: { query: "pizza" }, fields: [] },
        ]
    ) {
        await assertRejects(() => run(search, bad), Error, "INVALID_INPUT");
    }
    // one-record operations refuse `limit`; optional-account operations
    // run signed out and refuse `account`
    await assertRejects(
        () =>
            run("lobstr#youtube/videos/get", {
                options: { video: "dQw4w9WgXcQ" },
                limit: 2,
            }),
        Error,
        "INVALID_INPUT",
    );
    await assertRejects(
        () =>
            run("lobstr#x/profiles/get", {
                options: { profile: "nasa", account: "acc_1" },
            }),
        Error,
        "INVALID_INPUT",
    );
    // the near twin passes validation (it fails later, at the missing
    // fixture: proving the gate let it through)
    await assertRejects(
        () =>
            run(search, {
                options: { query: "pizza", zoom: 15, country: "fr" },
                fields: ["name"],
                limit: 5,
            }),
        Error,
        "zero upstream calls",
    );
});

Deno.test({
    name: "lobstr#google-maps/places/search live (gated on LOBSTR_API_KEY)",
    ignore: liveSkip("lobstr"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit("lobstr#google-maps/places/search"),
            input: {
                body: {
                    options: { query: "restaurants in Lyon" },
                    fields: ["name"],
                    limit: 1,
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const output = result.output as Record<string, Json>;
        assertEquals("balance" in output, false);
        assertEquals("cost" in output, false);
        assertEquals((output.results as Json[]).length, 1);
        assertEquals(result.usage.evidence, { PAGE: 1 });
    },
});
