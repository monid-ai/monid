import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const LIST_ID = "2636962f-518f-4e7d-ae9b-e62725999ec5";

Deno.test("scrapely job readers: the identity IS the vendor's path", async () => {
    for (
        const id of [
            "scrapely#lists/{list_id}",
            "scrapely#lists/{list_id}/users",
        ]
    ) {
        const unit = await testSealedUnit(id);
        assertEquals(unit.doc.id, id);
        assertEquals(unit.doc.request.method, "GET");
        assert(unit.doc.request.url.includes("/{list_id}"), id);
        assertEquals(unit.doc.usage.model.kind, "FREE");
    }
});

Deno.test("scrapely#lists/{list_id}: reading a charged job bills NOTHING", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("scrapely#lists/{list_id}"),
        input: { pathParams: { list_id: LIST_ID } },
        mode: "replay",
        fixture: await loadFixture(`${chains}list-status-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    // the body says list.charged_usd 0.00003 (the whole job) — nested, so
    // the provider's top-level claim never sees it
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as { list: { charged_usd: number } };
    assertEquals(output.list.charged_usd, 0.00003);
});

Deno.test("scrapely#lists/{list_id}/users: a page of users, free", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("scrapely#lists/{list_id}/users"),
        input: { pathParams: { list_id: LIST_ID }, queryParams: { limit: 2 } },
        mode: "replay",
        fixture: await loadFixture(`${chains}list-users-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as { users: unknown[] }).users.length,
        2,
    );
});
