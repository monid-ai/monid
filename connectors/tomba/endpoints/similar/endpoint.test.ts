import { assertEquals } from "@std/assert";
import { liveSkip } from "@shared/testing";
import { TOMBA_KEYS } from "../../schema/auth.ts";
import {
    assertGate,
    assertLive,
    assertProviderError,
    estimate,
    replay,
} from "../../test-data.ts";

const ID = "tomba#similar";

Deno.test(`${ID} happy (synthetic): a page of results — 1 search credit`, async () => {
    const { result, fixture } = await replay(ID, "happy");
    assertEquals(result.usage, {
        credits: { search: 1 },
        evidence: { PAGE: 1 },
    });
    // the whole vendor body relays untouched — no billing field stripped
    // or added, the result count is the fixture's
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} estimate: one page — 1 search credit`, async () => {
    assertEquals(
        await estimate(ID, { queryParams: { domain: "stripe.com" } }),
        { credits: { search: 1 }, evidence: { PAGE: 1 } },
    );
});

Deno.test(`${ID} no similar companies (data null): free`, async () => {
    const { result } = await replay(ID, "miss");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { PAGE: 0 } });
});

Deno.test(`${ID}: the schema gate — domain|company, no limit`, () =>
    assertGate(ID, [
        { queryParams: {} },
        // the vendor's limit only raises the price of the same page
        { queryParams: { domain: "stripe.com", limit: 10 } },
        { queryParams: { company: "St" } },
    ], [
        { queryParams: { company: "Stripe" } },
        { queryParams: { domain: "stripe.com", page: 2 } },
    ]));

Deno.test(`${ID} provider error (synthetic 401): zero usage, the errors envelope digested`, () =>
    assertProviderError(ID));

Deno.test({
    name: `${ID} live (gated on TOMBA_CREDENTIALS_API_KEY + _SECRET_KEY)`,
    ignore: liveSkip("tomba", TOMBA_KEYS),
    fn: () => assertLive(ID),
});
