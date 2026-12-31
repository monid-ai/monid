import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "axelviq#v1/domain";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

for (const status of [200, 403, 429]) {
    Deno.test(ID + " replay HTTP " + status, async () => {
        const unit = await testSealedUnit(ID);
        const fixture = await loadFixture(
            fixturesDir + "synthetic-" + status + ".json",
        );
        const result = await runEndpoint({
            unit,
            input: { queryParams: { domain: "example.com" } },
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, status);
        assertEquals(result.isProviderError, status !== 200);
        if (status === 200) {
            assertEquals(result.output, fixture.calls[0].res.body);
            assertEquals(result.usage, {
                credits: { default: 1 },
                evidence: { CALL: 1 },
            });
        } else {
            assertEquals(result.usage, { credits: {}, evidence: {} });
        }
    });
}

Deno.test(
    ID + " rejects missing or malformed targets before dispatch",
    async () => {
        const unit = await testSealedUnit(ID);
        const fixture = await loadFixture(fixturesDir + "synthetic-200.json");
        const invalid: Record<string, string>[] = [
            {},
            { domain: "example.com", extra: "foo" },
            ...[
                "",
                "https://example.com",
                "example.com/path",
                "a..com",
                "a b.com",
                "user@example.com",
                "example.com:443",
                "a".repeat(64) + ".com",
            ].map((domain) => ({ domain })),
        ];
        for (const queryParams of invalid) {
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
    },
);

Deno.test({
    name: ID +
        " live (requires credentials and AXELVIQ_ALLOW_PAID_TEST=1, consumes one call)",
    ignore: liveSkip("axelviq") ||
        Deno.env.get("AXELVIQ_ALLOW_PAID_TEST") !== "1",
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { queryParams: { domain: "example.com" } },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        assertEquals(result.usage, {
            credits: { default: 1 },
            evidence: { CALL: 1 },
        });
        const report = result.output as Record<string, unknown>;
        assertEquals(report.domain, "example.com");
        for (const key of ["dns", "email", "ssl"]) {
            assertEquals(
                Object.prototype.toString.call(report[key]),
                "[object Object]",
            );
        }
    },
});
