import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "reversecontact#v2/contact/email/verify";
const asRecord = (value: Json | undefined) =>
    value as Record<string, Json | undefined>;

const run = async (fixture: string) =>
    runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { email: "jane.doe@example.com" } },
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}${fixture}.json`),
    });

Deno.test(`${ID} an invalid verdict is a result, not a miss: 200, 1 credit`, async () => {
    const result = await run("synthetic-contact-verify-invalid");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { CREDIT: 1 },
    });
    const output = asRecord(result.output);
    assertEquals("quotas" in output, false);
    assertEquals(asRecord(output.data).result, {
        email: "jane.doe@example.com",
        status: "invalid",
    });
});

Deno.test(`${ID} a check that fails before its verdict is a 502, refunded`, async () => {
    const result = await run("synthetic-contact-verify-error");
    assertEquals(result.httpStatus, 502);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(asRecord(result.output).code, "fetch-data-error");
});
