import { assertEquals } from "@std/assert";
import { runEndpoint, testSealedUnit } from "@shared/testing";
import { OWNED } from "../../../test-data.ts";

/**
 * ticketdesk#list-inboxes never calls Ticketdesk: it is served from the ownership window.
 * So it has no provider-error case and no live test (there is no
 * upstream call to fail or to run live), and no schema gate (it takes no
 * input).
 */
Deno.test("ticketdesk#list-inboxes happy: served from the ownership window only", async () => {
    // no fixture: any upstream call fails the test
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#list-inboxes"),
        input: {},
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, [{
        inbox_id: "7",
        email: "acme-support@e.ticketdesk.ai",
        name: "Acme Support",
        synced_at: "2026-12-20T00:00:00.000Z",
    }]);
});

Deno.test("ticketdesk#list-inboxes: a workspace with no inboxes gets an empty list", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("ticketdesk#list-inboxes"),
        input: {},
        mode: "replay",
    });
    assertEquals(result.output, []);
});
