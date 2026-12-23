import { assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { estimateEndpoint, runEndpoint, testSealedUnit } from "@shared/testing";
import { fixture, OWNED, replayAll } from "../../../test-data.ts";

Deno.test("ticketdesk#release-inboxes happy: inbox and agent deleted, then the RELEASES mark", async () => {
    const result = await replayAll({
        unit: await testSealedUnit("ticketdesk#release-inboxes"),
        input: { body: { inbox_id: "7" } },
        // both deletes must be made
        fixture: await fixture("synthetic-release-happy"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, { inbox_id: "7", status: "released" });
    assertEquals(result.resources?.releases, [{
        resource: "ticketdesk/inbox",
        externalId: "7",
    }]);
});

Deno.test("ticketdesk#release-inboxes provider error: a failed agent delete keeps the row for a retry", async () => {
    const result = await replayAll({
        unit: await testSealedUnit("ticketdesk#release-inboxes"),
        input: { body: { inbox_id: "7" } },
        fixture: await fixture("synthetic-release-agent-fails"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 500);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    // no release mark: the host keeps the ownership row
    assertEquals(result.resources, undefined);
});

Deno.test("ticketdesk#release-inboxes: an inbox you do not own is a 404, nothing deleted", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#release-inboxes"),
        input: { body: { inbox_id: "8" } },
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.resources, undefined);
});

Deno.test("ticketdesk#release-inboxes schema gate: near-valid bad inputs are INVALID_INPUT; the near-twin passes", async () => {
    const unit = await testSealedUnit("ticketdesk#release-inboxes");
    const rejected: Record<string, Json>[] = [
        {},
        { inbox_id: "0" },
        { inbox_id: 7 },
        { inbox_id: "7", agent_id: "11" },
    ];
    for (const body of rejected) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { body },
                    mode: "replay",
                    resources: OWNED,
                }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    assertEquals(
        await estimateEndpoint(unit, { body: { inbox_id: "7" } }),
        { credits: {}, evidence: {} },
    );
});

// No live test: it deletes a real inbox. Run it deliberately with
// `deno task engine:run`.
