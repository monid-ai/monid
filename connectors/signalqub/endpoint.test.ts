import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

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
        assertEquals(result.isProviderError, true);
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
