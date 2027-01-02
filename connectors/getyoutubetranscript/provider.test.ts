import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

/**
 * The getyoutubetranscript provider suite: what is true across the seven
 * docs (rate table, host, auth, fn interning, envelope unwrap, copy rules)
 * plus one recorded happy replay per endpoint. The transcript endpoint's
 * own cases live in endpoints/transcript/endpoint.test.ts.
 *
 * No response carries a usage meter, so there is no `consolidate`: the
 * rate table below, written as literals, is what stands between a typo and
 * a wrong bill.
 */

const ENDPOINTS = fromFileUrl(new URL("./endpoints/", import.meta.url));
const BASE = "https://getyoutubetranscript.com/api/v1";

/**
 * One GetYouTubeTranscript credit per successful call
 * (https://getyoutubetranscript.com/pricing and openapi.json, read
 * 2026-12-08). Every doc bills every 2xx, an empty list page included,
 * because that is what the vendor draws; every non-2xx bills nothing.
 */
const RATE: Record<string, { kind: string; amount: number }> = {
    "getyoutubetranscript#transcript": { kind: "PER_CALL", amount: 1 },
    "getyoutubetranscript#video": { kind: "PER_CALL", amount: 1 },
    "getyoutubetranscript#transcript/languages": {
        kind: "PER_CALL",
        amount: 1,
    },
    "getyoutubetranscript#search": { kind: "PER_CALL", amount: 1 },
    "getyoutubetranscript#channel/videos": { kind: "PER_CALL", amount: 1 },
    "getyoutubetranscript#playlist": { kind: "PER_CALL", amount: 1 },
    "getyoutubetranscript#video/comments": { kind: "PER_CALL", amount: 1 },
};

const FLAT_BILL = { credits: { default: 1 }, evidence: { CALL: 1 } };

/** Each endpoint's recorded happy input and fixture folder. */
const HAPPY: Record<string, { input: RunInput; folder: string }> = {
    "getyoutubetranscript#transcript": {
        input: { queryParams: { v: "jNQXAC9IVRw", timestamps: true } },
        folder: "transcript",
    },
    "getyoutubetranscript#transcript/languages": {
        input: { queryParams: { v: "jNQXAC9IVRw" } },
        folder: "transcript-languages",
    },
    "getyoutubetranscript#video": {
        input: { queryParams: { v: "jNQXAC9IVRw" } },
        folder: "video",
    },
    "getyoutubetranscript#search": {
        input: { queryParams: { q: "deno runtime tutorial", limit: 3 } },
        folder: "search",
    },
    "getyoutubetranscript#channel/videos": {
        input: { queryParams: { channel: "@jawed" } },
        folder: "channel-videos",
    },
    "getyoutubetranscript#playlist": {
        input: { queryParams: { list: "PLillGF-RfqbYE6Ik_EuXA2iZFcE082B3s" } },
        folder: "playlist",
    },
    "getyoutubetranscript#video/comments": {
        input: { queryParams: { v: "jNQXAC9IVRw" } },
        folder: "video-comments",
    },
};

const ids = async (): Promise<string[]> =>
    Object.keys((await testBundle()).endpoints)
        .filter((id) => id.startsWith("getyoutubetranscript#"))
        .sort();

const rejects = async (id: string, input: RunInput) =>
    await assertRejects(
        async () => await estimateEndpoint(await testSealedUnit(id), input),
        Error,
        "INVALID_INPUT",
        `${id} ${JSON.stringify(input)}`,
    );

/** The passing near-twin of a rejection: the gate lets it through and it
 *  holds one credit (a too-wide gate would fail this). */
const accepts = async (id: string, input: RunInput) =>
    assertEquals(
        await estimateEndpoint(await testSealedUnit(id), input),
        FLAT_BILL,
        `${id} must accept ${JSON.stringify(input)}`,
    );

// ---------------------------------------------------------------------------
// the catalog
// ---------------------------------------------------------------------------

Deno.test("getyoutubetranscript docs: the seven ids are exactly the rate table", async () => {
    assertEquals(await ids(), Object.keys(RATE).sort());
    assertEquals(Object.keys(HAPPY).sort(), Object.keys(RATE).sort());
});

Deno.test("getyoutubetranscript docs: one host, one header, one pool, no meter, no lifecycle", async () => {
    const bundle = await testBundle();
    for (const id of await ids()) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.request.url, `${BASE}/${id.split("#")[1]}`, id);
        assertEquals(doc.request.method, "GET", id);
        assertEquals(
            bundle.fnTable[doc.auth.inject.$fn.key].provenance,
            "presets#auth.header",
            id,
        );
        assertEquals(doc.auth.inject.$fn.args, ["x-api-key"], id);
        assertEquals(doc.timeouts, { requestMs: 60_000, runMs: 75_000 }, id);
        assertEquals(doc.usage.consolidate, undefined, id);
        assertEquals(doc.lifecycle, undefined, id);
        assertEquals(
            doc.meta.categories,
            id === "getyoutubetranscript#search"
                ? ["youtube", "video-search"]
                : ["youtube"],
            id,
        );
        assertEquals(doc.usage.model.kind, RATE[id].kind, id);
        assertEquals(
            (doc.usage.model as { consumes: Json }).consumes,
            { credit: "default", amount: RATE[id].amount },
            id,
        );
        assertEquals(doc.usage.credits, {
            default: { label: "GetYouTubeTranscript credits" },
        }, id);
    }
});

Deno.test("getyoutubetranscript fns: every doc is flat, so estimate and evidence are compiler-synthesized", async () => {
    const bundle = await testBundle();
    for (const id of await ids()) {
        for (const fn of ["estimate", "evidence"] as const) {
            assertEquals(
                bundle.fnTable[bundle.endpoints[id].usage[fn].$fn.key]
                    .provenance,
                "core#usage.synthesizedEmpty",
                `${id} ${fn}`,
            );
        }
    }
});

Deno.test("getyoutubetranscript fns: one provider output hook unwraps every doc", async () => {
    const bundle = await testBundle();
    const keys = new Set<string>();
    for (const id of await ids()) {
        const ref = bundle.endpoints[id].output.fromResponse;
        assert(ref, `${id}: the unwrap must run`);
        keys.add(ref.$fn.key);
    }
    assertEquals(keys.size, 1);
    assertEquals(
        bundle.fnTable[[...keys][0]].provenance,
        "connectors/getyoutubetranscript/provider.ts#output.fromResponse",
    );
});

Deno.test("getyoutubetranscript meta: no price, free or unlimited claims, and no fetch internals", async () => {
    const bundle = await testBundle();
    const banned = [
        /\$/,
        /\bfree of charge\b/i,
        /\bunlimited\b/i,
        /\bproxy|proxies\b/i,
        /\bscrap(e|ing)\b/i,
        /innertube/i,
        /yt-dlp/i,
    ];
    const texts: string[] = [
        JSON.stringify(bundle.providers["getyoutubetranscript"].meta),
    ];
    for (const id of await ids()) {
        texts.push(JSON.stringify(bundle.endpoints[id].meta));
    }
    for (const text of texts) {
        for (const pattern of banned) {
            assertEquals(pattern.test(text), false, `${pattern} in ${text}`);
        }
    }
});

// ---------------------------------------------------------------------------
// recorded replays
// ---------------------------------------------------------------------------

for (const [id, { input, folder }] of Object.entries(HAPPY)) {
    Deno.test(`${id} happy (recorded 2026-12-08): unwrapped data, one credit`, async () => {
        const fixture = await loadFixture(
            `${ENDPOINTS}${folder}/fixtures/happy.json`,
        );
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input,
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        assertEquals(result.usage, FLAT_BILL);
        const raw = fixture.calls[0].res.body as Record<string, Json>;
        assertEquals(raw.success, true);
        // the caller receives the vendor's `data` object itself, untouched
        assertEquals(result.output, raw.data);
    });
}

Deno.test("getyoutubetranscript#search an empty 2xx page is charged one credit, as the vendor charges it", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("getyoutubetranscript#search"),
        input: { queryParams: { q: "zzqxv no such video zzqxv" } },
        mode: "replay",
        fixture: await loadFixture(
            `${ENDPOINTS}search/fixtures/synthetic-empty.json`,
        ),
    });
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, FLAT_BILL);
    assertEquals(
        (result.output as Record<string, Json>).video_results,
        [],
    );
});

Deno.test("getyoutubetranscript#transcript/languages captions off: an empty 2xx list is charged one credit", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(
            "getyoutubetranscript#transcript/languages",
        ),
        input: { queryParams: { v: "AAAAAAAAAAA" } },
        mode: "replay",
        fixture: await loadFixture(
            `${ENDPOINTS}transcript-languages/fixtures/synthetic-empty.json`,
        ),
    });
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, FLAT_BILL);
    assertEquals(result.output, { video_id: "AAAAAAAAAAA", languages: [] });
});

// Error replays (404, 429, 400) live in each endpoint's own suite.

// ---------------------------------------------------------------------------
// schema gates
// ---------------------------------------------------------------------------

Deno.test("getyoutubetranscript schema gate: required ids, enums and strict params", async () => {
    await rejects("getyoutubetranscript#video", { queryParams: {} });
    await rejects("getyoutubetranscript#video", {
        queryParams: { v: "dQw4w9WgXcQ", extra: "x" },
    });
    await rejects("getyoutubetranscript#transcript/languages", {
        queryParams: { v: "" },
    });
    // q has a 2-character floor: one character fails, two pass
    await rejects("getyoutubetranscript#search", {
        queryParams: { q: "a" },
    });
    await accepts("getyoutubetranscript#search", {
        queryParams: { q: "aa" },
    });
    await rejects("getyoutubetranscript#search", {
        queryParams: { q: "lofi", type: "playlist" },
    });
    await accepts("getyoutubetranscript#search", {
        queryParams: { q: "lofi", type: "video" },
    });
    await accepts("getyoutubetranscript#search", {
        queryParams: { q: "lofi", type: "channel" },
    });
    await rejects("getyoutubetranscript#channel/videos", {
        queryParams: { channel: "@jawed", tab: "community" },
    });
    for (const tab of ["videos", "shorts", "streams"]) {
        await accepts("getyoutubetranscript#channel/videos", {
            queryParams: { channel: "@jawed", tab },
        });
    }
    await rejects("getyoutubetranscript#channel/videos", {
        queryParams: { channel: "@jawed", sort: "newest" },
    });
    for (const sort of ["latest", "popular", "oldest"]) {
        await accepts("getyoutubetranscript#channel/videos", {
            queryParams: { channel: "@jawed", sort },
        });
    }
    await rejects("getyoutubetranscript#playlist", {
        queryParams: { playlist: "PL123" },
    });
    await rejects("getyoutubetranscript#video/comments", {
        queryParams: { continuation: "c_abc" },
    });
    // every doc holds one credit up front
    for (const id of await ids()) {
        assertEquals(
            await estimateEndpoint(await testSealedUnit(id), HAPPY[id].input),
            FLAT_BILL,
            id,
        );
    }
});

// ---------------------------------------------------------------------------
// live (gated on GETYOUTUBETRANSCRIPT_CREDENTIALS_API_KEY)
// ---------------------------------------------------------------------------

Deno.test({
    name: "getyoutubetranscript live: video details (one credit)",
    ignore: liveSkip("getyoutubetranscript"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit("getyoutubetranscript#video"),
            input: { queryParams: { v: "jNQXAC9IVRw" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, FLAT_BILL);
        assertEquals(
            (result.output as Record<string, Json>).video_id,
            "jNQXAC9IVRw",
        );
    },
});
