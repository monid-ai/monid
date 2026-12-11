import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const ID = "hirepulse#company-intent";

/**
 * Rate table. $0.01 per result with `status` `ok`. Source:
 * https://api.gethirepulse.xyz/openapi.json, the `x-payment-info` price on
 * `POST /v1/company-intent` (fixed, USD 0.010000), verified 2026-12-11.
 * Any other status is free.
 */
const RATE_PER_RESULT_USD = 0.01;

const run = async (fixture: string, domain: string) =>
    runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { domain } },
        mode: "replay",
        fixture: await loadFixture(`${fixturesDir}${fixture}`),
    });

Deno.test("hirepulse#company-intent happy: status ok bills one result at $0.01", async () => {
    const result = await run("happy.json", "ramp.com");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: RATE_PER_RESULT_USD },
        evidence: { RESULT: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.status, "ok");
    assertEquals(typeof output.intent_score, "number");
});

Deno.test("hirepulse#company-intent not_found is free", async () => {
    const result = await run("not-found.json", "neverssl.com");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as Record<string, unknown>).status,
        "not_found",
    );
});

Deno.test("hirepulse#company-intent provider error: 401 is data, zero usage", async () => {
    const result = await run("provider-error.json", "ramp.com");
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("hirepulse#company-intent schema gate: rejects a near-valid domain, passes its twin", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    // a path separator instead of a dot is not a hostname
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { body: { domain: "ramp/com" } },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    // a full URL is not a bare hostname
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { body: { domain: "https://ramp.com" } },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    // near-twin: the bare hostname passes the same gate
    const nearTwin = await runEndpoint({
        unit,
        input: { body: { domain: "ramp.com" } },
        mode: "replay",
        fixture,
    });
    assertEquals(nearTwin.isProviderError, false);
    assertEquals(nearTwin.httpStatus, 200);
});

Deno.test({
    name: "hirepulse#company-intent live (gated on HIREPULSE_API_KEY)",
    ignore: liveSkip("hirepulse"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { domain: "ramp.com" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const output = result.output as Record<string, unknown>;
        assertEquals(
            // the documented HTTP 200 statuses (openapi.json v0.5.0)
            ["ok", "no_open_jobs", "unreachable", "not_found"].includes(
                output.status as string,
            ),
            true,
            `unexpected status ${String(output.status)}`,
        );
        assertEquals(output.domain, "ramp.com");
        if (output.status === "ok") {
            const score = output.intent_score;
            assertEquals(typeof score, "number");
            assertEquals(
                (score as number) >= 0 && (score as number) <= 100,
                true,
            );
            assertEquals(typeof output.total_open_roles, "number");
        }
    },
});
