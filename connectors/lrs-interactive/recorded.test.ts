import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    scrubJson,
    testSealedUnit,
} from "@shared/testing";
import recordingPlan from "./RECORDING_PLAN.json" with { type: "json" };

interface RecordingCase {
    endpoint: string;
    path: string;
    micro_usd: number;
    input: NonNullable<RunInput["body"]>;
}

const cases = recordingPlan as unknown as RecordingCase[];
const sharedFixturePath = fromFileUrl(
    new URL("./fixtures/success.json", import.meta.url),
);

function assertNoCredential(value: Json): void {
    if (typeof value === "string") {
        assert(
            !/\bBearer\s+[A-Za-z0-9_-]{16,}|-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/i
                .test(value),
            "Unexpected credential-shaped value in recorded fixture",
        );
    } else if (Array.isArray(value)) {
        value.forEach(assertNoCredential);
    } else if (value !== null && typeof value === "object") {
        for (const [key, child] of Object.entries(value)) {
            if (
                /^(api[_-]?key|authorization|access[_-]?token|refresh[_-]?token|client[_-]?secret|private[_-]?key|password|cookie|set-cookie)$/i
                    .test(key)
            ) {
                assert(
                    child === null || child === "" || child === "REDACTED",
                    "Unexpected unredacted credential field in recorded fixture",
                );
            }
            assertNoCredential(child);
        }
    }
}

Deno.test("LRS replay cases cover exactly 24 distinct paid routes", () => {
    assertEquals(cases.length, 24);
    assertEquals(new Set(cases.map((row) => row.endpoint)).size, 24);
    assertEquals(new Set(cases.map((row) => row.path)).size, 24);
    assertEquals(cases.reduce((sum, row) => sum + row.micro_usd, 0), 118_000);
});

for (const row of cases) {
    Deno.test(
        row.endpoint + " shared recorded lifecycle replay and settlement",
        async () => {
            assert((await Deno.stat(sharedFixturePath)).size <= 32 * 1024);
            const fixture = await loadFixture(sharedFixturePath);
            assertEquals(fixture.calls.length, 1);
            const call = fixture.calls[0];
            assertEquals(call.req.method, "POST");
            assertEquals(call.req.url, "{{request.url}}");
            assertEquals(call.req.body, { url: "https://example.com/" });
            assertEquals(call.res.status, 200);
            assertEquals(call.res.body, scrubJson(call.res.body));
            assertNoCredential(call.res.body);
            // The shared success chain is derived from one real URL verify call.
            // It checks the common lifecycle, not every vendor-specific output.
            // The upstream recorder excludes vendor charge headers. Replay proves
            // this connector's fixed settlement, not a new vendor debit.
            const unit = await testSealedUnit(row.endpoint);
            const input = { body: row.input };
            const expectedCredits = { default: row.micro_usd / 1_000_000 };
            const result = await runEndpoint({
                unit,
                input,
                mode: "replay",
                fixture,
            });
            assertEquals(result.httpStatus, 200);
            assertEquals(result.isProviderError, false);
            assertEquals(result.output, call.res.body);
            assertEquals(result.usage.credits, expectedCredits);
            assertEquals(
                (await estimateEndpoint(unit, input)).credits,
                expectedCredits,
            );
        },
    );
}
