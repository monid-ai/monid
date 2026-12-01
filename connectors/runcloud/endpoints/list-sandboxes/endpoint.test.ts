import { assertEquals } from "@std/assert";
import { runEndpoint, testSealedUnit } from "@shared/testing";
import { OWNED, RECORDED_ID } from "../../sandbox_test_support.ts";

const ID = "runcloud#list-sandboxes";

/**
 * /list-sandboxes reads the ownership window only and makes no upstream
 * call, so every test runs without a fixture (any call fails the test),
 * and it has no live test: there is nothing upstream to check.
 */

Deno.test(`${ID}: lists exactly the owned sandboxes from the window, free, no upstream call`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {},
        mode: "replay",
        resources: [
            ...OWNED,
            {
                resource: "saperly/phone-number",
                externalId: "num-1",
                data: { country: "US", numberType: "local" },
            },
        ],
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, [
        {
            sandboxId: RECORDED_ID,
            image: "runcloud/agent-base",
            milliCpu: 125,
            memMb: 128,
        },
        { sandboxId: "sbx_1" },
    ]);
    assertEquals(result.timing.attempts, 0);
});

Deno.test(`${ID}: a workspace that owns none gets an empty list`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {},
        mode: "replay",
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.output, []);
});
