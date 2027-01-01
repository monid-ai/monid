import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const cases: [string, string, Record<string, string>][] = [
    ["youtube/channel", "youtube-channel", { "handle": "NASA" }],
    ["youtube/channel/videos", "youtube-channel-videos", { "handle": "NASA" }],
    ["youtube/channel/shorts", "youtube-channel-shorts", { "handle": "nasa" }],
    ["youtube/channel/community-posts", "youtube-channel-community-posts", {
        "handle": "nasa",
    }],
    ["instagram/profile", "instagram-profile", { "username": "nasa" }],
    ["instagram/basic-profile", "instagram-basic-profile", {
        "userId": "25025320",
    }],
    ["instagram/user/posts", "instagram-user-posts", { "handle": "nasa" }],
    ["facebook/profile", "facebook-profile", { "handle": "nasa" }],
    ["facebook/profile/posts", "facebook-profile-posts", { "handle": "nasa" }],
    ["facebook/profile/reels", "facebook-profile-reels", {
        "handle": "natgeo",
    }],
    ["linkedin/company", "linkedin-company", { "handle": "microsoft" }],
    ["linkedin/company/posts", "linkedin-company-posts", {
        "handle": "microsoft",
    }],
    ["linkedin/profile", "linkedin-profile", { "handle": "satyanadella" }],
];
for (const [path, folder, queryParams] of cases) {
    const id = "signalqub#" + path;
    const input = { queryParams };
    const load = () =>
        loadFixture(
            fromFileUrl(
                new URL(
                    "./endpoints/" + folder + "/fixtures/success.json",
                    import.meta.url,
                ),
            ),
        );
    Deno.test(
        id + " replays the recorded GET and removes account fields",
        async () => {
            const unit = await testSealedUnit(id);
            const fixture = await load();
            const result = await runEndpoint({
                unit,
                input,
                mode: "replay",
                fixture,
            });
            assertEquals(result.httpStatus, 200);
            assertEquals(result.isProviderError, false);
            const expected = {
                ...fixture.calls[0].res.body as Record<string, Json>,
            };
            assertEquals(expected.credits_charged, 1);
            delete expected.credits_remaining;
            delete expected.credits_charged;
            assertEquals(result.output, expected);
            assertEquals(result.usage, {
                credits: { default: 1 },
                evidence: { CREDIT: 1 },
            });
            assertEquals((await estimateEndpoint(unit, input)).credits, {
                default: 1,
            });
        },
    );
    Deno.test(
        id + " rejects missing identifiers and undeclared options",
        async () => {
            const unit = await testSealedUnit(id);
            for (
                const params of [{}, {
                    ...queryParams,
                    unexpected: true,
                }] as Record<string, Json>[]
            ) {
                await assertRejects(
                    () =>
                        runEndpoint({
                            unit,
                            input: { queryParams: params },
                            mode: "replay",
                        }),
                    Error,
                    "INVALID_INPUT",
                );
            }
        },
    );
    Deno.test({
        name: id + " live lookup",
        ignore: liveSkip("signalqub"),
        fn: async () => {
            const result = await runEndpoint({
                unit: await testSealedUnit(id),
                input,
                mode: "live",
            });
            assertEquals(result.httpStatus, 200);
            assertEquals(result.isProviderError, false);
        },
    });
}

Deno.test("SignalQub preserves zero charges and hides the operator balance", async () => {
    const unit = await testSealedUnit("signalqub#youtube/channel");
    const fixture = await loadFixture(
        fromFileUrl(
            new URL(
                "./endpoints/youtube-channel/fixtures/success.json",
                import.meta.url,
            ),
        ),
    );
    const input = { queryParams: { handle: "NASA" } };
    for (const cost of [0, 1]) {
        fixture.calls[0].res.body = {
            success: true,
            name: "NASA",
            credits_charged: cost,
            credits_remaining: 123,
        };
        const result = await runEndpoint({
            unit,
            input,
            mode: "replay",
            fixture,
        });
        assertEquals(result.output, { success: true, name: "NASA" });
        assertEquals(result.usage.credits.default ?? 0, cost);
    }
    for (
        const [status, error, code] of [[
            404,
            "YouTube channel unavailable.",
            "not_found",
        ], [403, "Invalid API key.", "request_failed"]] as const
    ) {
        fixture.calls[0].res = {
            status,
            body: { success: false, error, credits_charged: 0 },
        };
        const result = await runEndpoint({
            unit,
            input,
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, status);
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assertEquals((result.output as Record<string, Json>).code, code);
    }
});

Deno.test("SignalQub validates pagination and account identifiers", async () => {
    for (
        const [path, params] of [
            ["linkedin/company/posts", { handle: "microsoft", page: 8 }],
            ["instagram/basic-profile", { userId: "not-a-number" }],
            ["youtube/channel/videos", { handle: "NASA", sort: "unknown" }],
            ["facebook/profile", { handle: "https://facebook.com/nasa" }],
        ] as [string, Record<string, Json>][]
    ) {
        const unit = await testSealedUnit("signalqub#" + path);
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { queryParams: params },
                    mode: "replay",
                }),
            Error,
            "INVALID_INPUT",
        );
    }
});
