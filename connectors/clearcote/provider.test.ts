import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

/**
 * Provider-wide behaviour of the clearcote connector: the catalog entry,
 * the bearer inject, the euro `consolidate` and `fromError`. The run's own
 * lifecycle, billing and gates are in `endpoints/runs/endpoint.test.ts`.
 */

const chains = fromFileUrl(new URL("./fixtures/", import.meta.url));
const ID = "clearcote#runs";
const BODY = {
    task: "Return the main heading of this page.",
    url: "https://example.com/",
    maxGb: 0.02,
};

const replay = async (fixture: string) =>
    await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: BODY },
        mode: "replay",
        fixture: await loadFixture(`${chains}${fixture}.json`),
    });

Deno.test("clearcote: one endpoint, POST /api/v1/runs, web-scraping, locked", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints).filter((id) =>
        id.startsWith("clearcote#")
    );
    assertEquals(ids, [ID]);
    const doc = bundle.endpoints[ID];
    assertEquals(doc.request.url, "https://www.clearcotelabs.com/api/v1/runs");
    assertEquals(doc.request.method, "POST");
    assert(doc.meta.categories?.includes("web-scraping"));
    const lock = JSON.parse(
        await Deno.readTextFile(
            fromFileUrl(new URL("../ids.lock.json", import.meta.url)),
        ),
    ) as { endpoints: string[] };
    assert(lock.endpoints.includes(ID));
});

Deno.test("clearcote provenance: the run's hooks and job protocol are the provider's", async () => {
    const bundle = await testBundle();
    const doc = bundle.endpoints[ID];
    const from = (fn: { $fn: { key: string } } | undefined) => {
        assert(fn !== undefined);
        return bundle.fnTable[fn.$fn.key].provenance;
    };
    assertEquals(from(doc.auth.inject), "presets#auth.bearer");
    assertEquals(
        from(doc.usage.consolidate),
        "connectors/clearcote/provider.ts#usage.consolidate",
    );
    assertEquals(
        from(doc.output.fromError),
        "connectors/clearcote/provider.ts#output.fromError",
    );
    assertEquals(
        from(doc.lifecycle?.start),
        "connectors/clearcote/provider.ts#lifecycle.start",
    );
    assertEquals(
        from(doc.lifecycle?.poll),
        "connectors/clearcote/provider.ts#lifecycle.poll",
    );
    assertEquals(
        from(doc.lifecycle?.stop),
        "connectors/clearcote/provider.ts#lifecycle.stop",
    );
});

Deno.test("clearcote auth: Bearer key in the header, nothing in the URL", async () => {
    const seen: { url: string; headers: Headers }[] = [];
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (input, init) => {
                seen.push({
                    url: String(input),
                    headers: new Headers(init?.headers),
                });
                return Promise.resolve(
                    new Response(JSON.stringify({ error: "stop here" }), {
                        status: 400,
                    }),
                );
            },
        }),
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    await loaded.run({ body: BODY });
    assertEquals(seen.length, 1);
    assertEquals(seen[0].url, "https://www.clearcotelabs.com/api/v1/runs");
    assertEquals(seen[0].headers.get("authorization"), "Bearer test-key");
    assertEquals(seen[0].headers.get("content-type"), "application/json");
});

Deno.test("clearcote consolidate: the run's costEur.total is the claim, in micro-euros", async () => {
    const result = await replay("synthetic-run-succeeded");
    assertEquals(result.usage.credits, { default: 248 });
});

Deno.test("clearcote fromError: {error, code, retryAfterSec} -> message, code, retryAfterSec, raw", async () => {
    const fixture = await loadFixture(`${chains}synthetic-no-capacity.json`);
    const result = await replay("synthetic-no-capacity");
    assertEquals(result.httpStatus, 503);
    assertEquals(result.isProviderError, true);
    assertEquals(result.output, {
        message: "All browsers are busy right now; try again shortly.",
        code: "NO_CAPACITY",
        retryAfterSec: 12,
        raw: fixture.calls[0].res.body,
    });
});

Deno.test("clearcote fromError: an error without a code keeps the message", async () => {
    const result = await replay("invalid-key");
    assertEquals(result.httpStatus, 401);
    assertEquals(result.output, {
        message: "Missing or invalid API key.",
        raw: { error: "Missing or invalid API key." },
    });
});
