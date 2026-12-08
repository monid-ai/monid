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
 * The socialfetch provider suite. It holds what is true across every doc
 * (the rate table, the vendor meter, the error envelope) and the replay of
 * the flat endpoints, which share one shape (PER_CALL, a GET, the
 * provider's consolidate). Instagram profile, the one composite,
 * carries its own `endpoint.test.ts`.
 *
 * The fixtures were recorded from live Social Fetch responses, trimmed and
 * anonymised; the 402 and 502 error cases are hand built from the
 * documented error envelope, because they cannot be triggered on demand.
 */

const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));

/**
 * Social Fetch's price per route (`x-socialfetch-pricing` in
 * https://www.socialfetch.dev/openapi.json and /pricing.json, read
 * 2026-12-08). Literals on purpose: deriving them from each doc's model
 * would make the test a tautology. A new endpoint must state its row here.
 */
const RATE: Record<string, { kind: string; amount?: number }> = {
    "socialfetch#v1/tiktok/profiles/{handle}": { kind: "PER_CALL", amount: 1 },
    "socialfetch#v1/tiktok/profiles/{handle}/videos": {
        kind: "PER_CALL",
        amount: 1,
    },
    "socialfetch#v2/instagram/profiles/{profile}": { kind: "COMPOSITE" },
    "socialfetch#v2/instagram/profiles/{profile}/media": {
        kind: "PER_CALL",
        amount: 1,
    },
    "socialfetch#v1/youtube/channel": { kind: "PER_CALL", amount: 1 },
    "socialfetch#v1/youtube/channels/videos": { kind: "PER_CALL", amount: 1 },
    "socialfetch#v1/twitter/profiles/{handle}": { kind: "PER_CALL", amount: 1 },
    "socialfetch#v1/twitter/profiles/{handle}/tweets": {
        kind: "PER_CALL",
        amount: 1,
    },
};

/** The flat endpoints: a happy input and the fixture it replays. */
const FLAT: Record<string, { input: RunInput; fixture: string }> = {
    "socialfetch#v1/tiktok/profiles/{handle}": {
        input: { pathParams: { handle: "nasa" } },
        fixture: "tiktok-profile",
    },
    "socialfetch#v1/tiktok/profiles/{handle}/videos": {
        input: {
            pathParams: { handle: "nasa" },
            queryParams: { sortBy: "latest", includePinned: false },
        },
        fixture: "tiktok-videos",
    },
    "socialfetch#v2/instagram/profiles/{profile}/media": {
        input: {
            pathParams: { profile: "nasa" },
            queryParams: { tab: "reels" },
        },
        fixture: "instagram-media",
    },
    "socialfetch#v1/youtube/channel": {
        input: { queryParams: { handle: "@NASA" } },
        fixture: "youtube-channel",
    },
    "socialfetch#v1/youtube/channels/videos": {
        input: {
            queryParams: { handle: "@NASA", sortBy: "latest" },
        },
        fixture: "youtube-videos",
    },
    "socialfetch#v1/twitter/profiles/{handle}": {
        input: { pathParams: { handle: "NASA" } },
        fixture: "twitter-profile",
    },
    "socialfetch#v1/twitter/profiles/{handle}/tweets": {
        input: {
            pathParams: { handle: "NASA" },
            queryParams: { limit: 10 },
        },
        fixture: "twitter-tweets",
    },
};

const socialfetchIds = async (): Promise<string[]> =>
    Object.keys((await testBundle()).endpoints)
        .filter((id) => id.startsWith("socialfetch#"))
        .sort();

const replay = async (id: string, input: RunInput, fixture: string) =>
    await runEndpoint({
        unit: await testSealedUnit(id),
        input,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}${fixture}.json`),
    });

const asRecord = (value: Json | undefined): Record<string, Json> =>
    value as Record<string, Json>;

Deno.test("socialfetch catalog surface: exactly the starter routes", async () => {
    assertEquals(await socialfetchIds(), Object.keys(RATE).sort());
});

Deno.test("socialfetch rate table: every doc's model matches the vendor price", async () => {
    const bundle = await testBundle();
    for (const [id, rate] of Object.entries(RATE)) {
        const model = bundle.endpoints[id].usage.model as Record<string, Json>;
        assertEquals(model.kind, rate.kind, id);
        if (rate.amount !== undefined) {
            assertEquals(
                model.consumes,
                { credit: "default", amount: rate.amount },
                id,
            );
        }
    }
});

Deno.test("socialfetch provider: x-api-key auth on the public API origin", async () => {
    for (const id of Object.keys(RATE)) {
        const doc = (await testSealedUnit(id)).doc;
        assert(
            doc.request.url.startsWith("https://api.socialfetch.dev/v"),
            `${id}: ${doc.request.url}`,
        );
        assertEquals(doc.request.method, "GET", id);
        assertEquals(Object.keys(doc.usage.credits), ["default"], id);
    }
});

for (const [id, { input, fixture }] of Object.entries(FLAT)) {
    Deno.test(`${id} happy (recorded): charged what meta.creditsCharged says, which is removed from the output`, async () => {
        const recorded = await loadFixture(`${FIXTURES}${fixture}.json`);
        const raw = asRecord(recorded.calls[0].res.body);
        const result = await replay(id, input, fixture);
        assertEquals(result.isProviderError, false);
        assertEquals(result.httpStatus, 200);
        assertEquals(result.usage.credits, {
            default: asRecord(raw.meta).creditsCharged as number,
        });
        assertEquals(result.usage.evidence, { CALL: 1 });
        const output = asRecord(result.output);
        assertEquals(output.data, raw.data);
        const meta = asRecord(output.meta);
        assertEquals(meta.creditsCharged, undefined);
        assertEquals(meta.requestId, asRecord(raw.meta).requestId);
        assertEquals(meta.version, asRecord(raw.meta).version);
    });

    Deno.test(`${id} estimate: one flat credit`, async () => {
        assertEquals(
            await estimateEndpoint(await testSealedUnit(id), input),
            { credits: { default: 1 }, evidence: { CALL: 1 } },
        );
    });
}

Deno.test("socialfetch#v1/tiktok/profiles/{handle} not_found (recorded) is a 200 and still charged", async () => {
    const result = await replay(
        "socialfetch#v1/tiktok/profiles/{handle}",
        { pathParams: { handle: "sfnosuchaccount0xq7z" } },
        "tiktok-profile-not-found",
    );
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage.credits, { default: 1 });
    const data = asRecord(asRecord(result.output).data);
    assertEquals(data.lookupStatus, "not_found");
    assertEquals(data.profile, null);
});

Deno.test("socialfetch errors are data and free: 401 (recorded), 402 and 502 (hand built)", async () => {
    const cases: [string, RunInput, string, number, string][] = [
        [
            "socialfetch#v1/tiktok/profiles/{handle}",
            { pathParams: { handle: "nasa" } },
            "unauthorized",
            401,
            "unauthorized",
        ],
        [
            "socialfetch#v2/instagram/profiles/{profile}/media",
            { pathParams: { profile: "nasa" } },
            "insufficient-credits",
            402,
            "insufficient_credits",
        ],
        [
            "socialfetch#v1/youtube/channels/videos",
            { queryParams: { handle: "@NASA" } },
            "lookup-failed",
            502,
            "lookup_failed",
        ],
    ];
    for (const [id, input, fixture, status, code] of cases) {
        const result = await replay(id, input, fixture);
        assertEquals(result.httpStatus, status, id);
        assertEquals(result.isProviderError, true, id);
        assertEquals(result.usage, { credits: {}, evidence: {} }, id);
        assertEquals(
            asRecord(asRecord(result.output).error).code,
            code,
            id,
        );
    }
});

Deno.test("socialfetch schema gate: strict inputs and the vendor's bounds", async () => {
    const bad: [string, RunInput][] = [
        ["socialfetch#v1/tiktok/profiles/{handle}", {
            pathParams: { handle: "" },
        }],
        ["socialfetch#v1/tiktok/profiles/{handle}", {
            pathParams: { handle: "x".repeat(129) },
        }],
        ["socialfetch#v1/tiktok/profiles/{handle}", {
            pathParams: { handle: "nasa" },
            queryParams: { region: "GB" },
        }],
        // hostMedia carries a per file surcharge; it is not mirrored
        ["socialfetch#v1/tiktok/profiles/{handle}/videos", {
            pathParams: { handle: "nasa" },
            queryParams: { hostMedia: true },
        }],
        ["socialfetch#v1/tiktok/profiles/{handle}/videos", {
            pathParams: { handle: "nasa" },
            queryParams: { sortBy: "oldest" },
        }],
        ["socialfetch#v1/tiktok/profiles/{handle}/videos", {
            pathParams: { handle: "x".repeat(129) },
        }],
        ["socialfetch#v2/instagram/profiles/{profile}/media", {
            pathParams: { profile: "nasa" },
            queryParams: { tab: "stories" },
        }],
        ["socialfetch#v1/youtube/channel", {
            queryParams: { handle: "x".repeat(65) },
        }],
        ["socialfetch#v1/youtube/channels/videos", {
            queryParams: { handle: "@NASA", limit: 10 },
        }],
        ["socialfetch#v1/twitter/profiles/{handle}", {
            pathParams: { handle: "NASA" },
            queryParams: { by: "name" },
        }],
        ["socialfetch#v1/twitter/profiles/{handle}/tweets", {
            pathParams: { handle: "NASA" },
            queryParams: { limit: 0 },
        }],
        ["socialfetch#v1/twitter/profiles/{handle}/tweets", {
            pathParams: { handle: "NASA" },
            queryParams: { limit: 101 },
        }],
    ];
    for (const [id, input] of bad) {
        await assertRejects(
            async () => await estimateEndpoint(await testSealedUnit(id), input),
            Error,
            "INVALID_INPUT",
            `${id} ${JSON.stringify(input)}`,
        );
    }
});

/** Live checks: gated on SOCIALFETCH_CREDENTIALS_API_KEY plus a public
 *  account per platform, given by the operator in an environment variable.
 *  Each reports ignored without them, never a silent pass. */
const LIVE: [string, string, (handle: string) => RunInput][] = [
    ["TIKTOK", "socialfetch#v1/tiktok/profiles/{handle}", (handle) => ({
        pathParams: { handle },
    })],
    ["TIKTOK", "socialfetch#v1/tiktok/profiles/{handle}/videos", (
        handle,
    ) => ({ pathParams: { handle } })],
    ["INSTAGRAM", "socialfetch#v2/instagram/profiles/{profile}/media", (
        profile,
    ) => ({ pathParams: { profile } })],
    ["YOUTUBE", "socialfetch#v1/youtube/channel", (handle) => ({
        queryParams: { handle },
    })],
    ["YOUTUBE", "socialfetch#v1/youtube/channels/videos", (handle) => ({
        queryParams: { handle },
    })],
    ["X", "socialfetch#v1/twitter/profiles/{handle}", (handle) => ({
        pathParams: { handle },
    })],
    ["X", "socialfetch#v1/twitter/profiles/{handle}/tweets", (handle) => ({
        pathParams: { handle },
    })],
];

for (const [platform, id, toInput] of LIVE) {
    const variable = `SOCIALFETCH_E2E_${platform}_HANDLE`;
    const handle = Deno.env.get(variable);
    Deno.test({
        name:
            `${id} live (gated on SOCIALFETCH_CREDENTIALS_API_KEY and ${variable})`,
        ignore: liveSkip("socialfetch") || !handle,
        fn: async () => {
            assert(handle, `ignore gates on ${variable}`);
            const result = await runEndpoint({
                unit: await testSealedUnit(id),
                input: toInput(handle),
                mode: "live",
            });
            assertEquals(
                result.isProviderError,
                false,
                JSON.stringify(result.output),
            );
            const output = asRecord(result.output);
            assert(asRecord(output.data).lookupStatus !== undefined);
            assertEquals(asRecord(output.meta).creditsCharged, undefined);
            assertEquals(result.usage.credits, { default: 1 });
        },
    });
}
