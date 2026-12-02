import { assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import {
    assertInputAccepted,
    liveSkip,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import {
    fixture,
    HIDDEN,
    OWNED,
    RECORDED_ID,
    withLiveSandbox,
} from "../../sandbox_test_support.ts";

const ID = "runcloud#destroy-sandbox";

Deno.test(`${ID}: a recorded destroy answers 202 destroying, free, and marks the release`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { pathParams: { sandboxId: RECORDED_ID } },
        mode: "replay",
        fixture: await fixture("sandbox-destroy"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 202);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const out = result.output as Record<string, Json>;
    assertEquals(out.state, "destroying");
    for (const key of HIDDEN) assertEquals(out[key], undefined, key);
    assertEquals(result.resources?.releases, [{
        resource: "runcloud/sandbox",
        externalId: RECORDED_ID,
    }]);
});

Deno.test(`${ID}: a refused destroy is data, and the sandbox stays tracked`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { pathParams: { sandboxId: "sbx_1" } },
        mode: "replay",
        fixture: await fixture("synthetic-sandbox-release-refused"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 409);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.resources, undefined);
});

Deno.test(`${ID}: a FOREIGN sandbox is the uniform 404, upstream untouched`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { pathParams: { sandboxId: "sbx_FOREIGN" } },
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.timing.attempts, 0);
    assertEquals(result.resources, undefined);
});

Deno.test(`${ID}: the gate refuses an empty id`, async () => {
    const unit = await testSealedUnit(ID);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { pathParams: { sandboxId: "" } },
                mode: "replay",
                resources: OWNED,
            }),
        Error,
        "INVALID_INPUT",
    );
    await assertInputAccepted({
        unit,
        input: { pathParams: { sandboxId: "s" } },
        mode: "replay",
        resources: OWNED,
    });
});

Deno.test({
    name: `${ID} live (gated on RUNCLOUD_API_KEY)`,
    ignore: liveSkip("runcloud"),
    fn: async () => {
        // withLiveSandbox destroys through this endpoint and asserts it;
        // a second destroy of the ended sandbox is still not an error
        let id = "";
        let rows: Parameters<Parameters<typeof withLiveSandbox>[0]>[1] = [];
        await withLiveSandbox((sandboxId, owned) => {
            id = sandboxId;
            rows = owned;
            return Promise.resolve();
        });
        const again = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { pathParams: { sandboxId: id } },
            mode: "live",
            resources: rows,
        });
        assertEquals(again.isProviderError, false);
    },
});
