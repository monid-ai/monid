import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { RunInput } from "@shared/core";
import {
    assertInputAccepted,
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const root = fromFileUrl(new URL("./", import.meta.url));
const fixtures = `${root}fixtures/`;
const SEARCH = "tapline#pinterest/search";

/** One recorded case per endpoint: its input and the usage its card settles. */
interface RecordedCase {
    id: string;
    fixture: string;
    input: RunInput;
    /** The top-level key that carries the data. */
    shape: string;
    usage: {
        credits: Record<string, number>;
        evidence: Record<string, number>;
    };
}

const CASES: RecordedCase[] = JSON.parse(
    await Deno.readTextFile(`${root}test-inputs.json`),
);

Deno.test("tapline: test-inputs.json covers every compiled endpoint once", async () => {
    const bundle = await testBundle();
    const compiled = Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("tapline#"))
        .sort();
    assertEquals(CASES.map((c) => c.id).sort(), compiled);
});

for (const c of CASES) {
    Deno.test(`${c.id} happy (recorded): card usage, body relayed verbatim`, async () => {
        const fixture = await loadFixture(`${root}${c.fixture}`);
        const result = await runEndpoint({
            unit: await testSealedUnit(c.id),
            input: c.input,
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        assertEquals(result.usage, c.usage);
        assertEquals(result.output, fixture.calls[0].res.body);
    });

    Deno.test(`${c.id} provider error (401): normalized, zero usage`, async () => {
        const ok = await loadFixture(`${root}${c.fixture}`);
        const denied = await loadFixture(
            `${fixtures}recorded-unauthorized.json`,
        );
        const result = await runEndpoint({
            unit: await testSealedUnit(c.id),
            input: c.input,
            mode: "replay",
            fixture: {
                ...ok,
                calls: [{ req: ok.calls[0].req, res: denied.calls[0].res }],
            },
        });
        assertEquals(result.httpStatus, 401);
        assertEquals(result.isProviderError, true);
        assertEquals(result.usage, { credits: {}, evidence: {} });
    });

    Deno.test(`${c.id} schema gate: rejects the recorded input plus an unknown key`, async () => {
        const slot = c.input.queryParams ? "queryParams" : "pathParams";
        const fixture = await loadFixture(`${root}${c.fixture}`);
        const unit = await testSealedUnit(c.id);
        await assertInputAccepted({
            unit,
            input: c.input,
            mode: "replay",
            fixture,
        });
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: {
                        ...c.input,
                        [slot]: { ...c.input[slot], not_a_param: "x" },
                    },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
        );
    });

    Deno.test({
        name: `${c.id} live (gated on TAPLINE_API_KEY)`,
        ignore: liveSkip("tapline"),
        fn: async () => {
            const result = await runEndpoint({
                unit: await testSealedUnit(c.id),
                input: c.input,
                mode: "live",
            });
            assertEquals(
                result.isProviderError,
                false,
                JSON.stringify(result.output),
            );
            assert(
                (result.output as Record<string, unknown>)[c.shape] != null,
                `${c.id}: live response has no ${c.shape}`,
            );
        },
    });
}

Deno.test("tapline: every endpoint names the integration and links live docs", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints).filter((id) =>
        id.startsWith("tapline#")
    );
    assert(ids.length > 0);
    for (const id of ids) {
        const doc = bundle.endpoints[id];
        assert(
            doc.request.url.startsWith("https://api.tapline.sh/v"),
            `${id}: ${doc.request.url}`,
        );
        assertEquals(
            doc.request.headers?.["User-Agent"],
            "tapline-monid-connector",
        );
        assert(doc.meta.docsUrl?.startsWith("https://tapline.sh/"), id);
        assert((doc.meta.categories ?? []).length > 0, id);
    }
});

Deno.test(`${SEARCH} empty page (200): zero usage`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(SEARCH),
        input: { queryParams: { query: "zxqv no such pin 7f3k" } },
        mode: "replay",
        fixture: await loadFixture(`${fixtures}synthetic-empty.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test(`${SEARCH} provider error (recorded 401): normalized, zero usage`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(SEARCH),
        input: { queryParams: { query: "italian pot roast" } },
        mode: "replay",
        fixture: await loadFixture(`${fixtures}recorded-unauthorized.json`),
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.message, "API key is invalid.");
    assertEquals(output.error_code, "unauthenticated");
});

Deno.test("tapline#tiktok/profile not found (recorded 404): zero usage", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("tapline#tiktok/profile"),
        input: {
            queryParams: { handle: "zxqv.no.such.7f3k9" },
        },
        mode: "replay",
        fixture: await loadFixture(`${fixtures}recorded-not-found.json`),
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${SEARCH} schema gate: rejects an empty query and an ignored vendor param`, async () => {
    const unit = await testSealedUnit(SEARCH);
    const fixture = await loadFixture(`${fixtures}synthetic-empty.json`);
    await assertInputAccepted({
        unit,
        input: { queryParams: { query: "q" } },
        mode: "replay",
        fixture,
    });
    const rejected: Record<string, string | boolean>[] = [
        { query: "" },
        { query: "q", trim: true },
    ];
    for (const queryParams of rejected) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { queryParams },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
        );
    }
});

Deno.test("tapline#tiktok/profile/videos add-on: one credit per 20 videos read", async () => {
    const recorded = await loadFixture(`${fixtures}synthetic-addon.json`);
    const { req, res } = recorded.calls[0];
    const body = res.body as { videos: typeof res.body[] };
    const expected: [videos: number, credits: number, reads: number][] = [
        [0, 0, 0],
        [20, 2, 1],
        [21, 3, 2],
        [35, 3, 2],
    ];
    for (const [count, credits, reads] of expected) {
        const videos = Array.from({ length: count }, () => body.videos[0]);
        const result = await runEndpoint({
            unit: await testSealedUnit("tapline#tiktok/profile/videos"),
            input: {
                queryParams: {
                    handle: "stoolpresidente",
                    include_exact_stats: true,
                },
            },
            mode: "replay",
            fixture: {
                ...recorded,
                calls: [{ req, res: { ...res, body: { ...body, videos } } }],
            },
        });
        assertEquals(result.usage, {
            credits: credits > 0 ? { default: credits } : {},
            evidence: { call: count > 0 ? 1 : 0, exact_stats: reads },
        });
    }
});

Deno.test("tapline: either-or endpoints reject a call that names no target", async () => {
    const accepted: Record<string, Record<string, string>[]> = {
        "tapline#facebook/ad-library/ads": [{ query: "nike" }, {
            page_id: "15087023444",
        }],
        "tapline#instagram/user/reels": [{ handle: "nike" }, {
            user_id: "13460080",
        }],
        "tapline#tiktok/profile": [{ handle: "nike" }, { user_id: "123456" }],
        "tapline#tiktok/profile/videos": [
            { handle: "nike" },
            { user_id: "123456" },
            { sec_uid: "MS4wLjABAAAAexample" },
            { handle: "nike", user_id: "123456" },
        ],
        "tapline#twitter/profile": [{ handle: "NASA" }, {
            user_id: "11348282",
        }],
    };
    const fixture = await loadFixture(`${fixtures}synthetic-empty.json`);
    for (const [id, inputs] of Object.entries(accepted)) {
        const unit = await testSealedUnit(id);
        for (const queryParams of inputs) {
            await assertInputAccepted({
                unit,
                input: { queryParams },
                mode: "replay",
                fixture,
            });
        }
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { queryParams: {} },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
        );
    }
});

Deno.test("tapline: every endpoint inherits the provider's auth and error fns", async () => {
    const bundle = await testBundle();
    const docs = CASES.map((c) => bundle.endpoints[c.id]);
    const provenance = (keys: (string | undefined)[]) => [
        ...new Set(keys.map((key) => key && bundle.fnTable[key].provenance)),
    ];
    const authKeys = docs.map((doc) => doc.auth?.inject.$fn.key);
    const errorKeys = docs.map((doc) => doc.output?.fromError?.$fn.key);
    assertEquals(new Set(authKeys).size, 1);
    assertEquals(new Set(errorKeys).size, 1);
    assertEquals(provenance(authKeys), ["presets#auth.header"]);
    assertEquals(provenance(errorKeys), [
        "connectors/tapline/provider.ts#output.fromError",
    ]);
});
