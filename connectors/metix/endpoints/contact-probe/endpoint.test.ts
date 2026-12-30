import { assert, assertEquals } from "@std/assert";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { assertGate, PROVIDER_UNAVAILABLE, replay } from "../../test-data.ts";

const ID = "metix#v1/contact/probe";
const CHAIN = "synthetic-contact-probe-ok";
const person = { linkedin_url: "https://www.linkedin.com/in/placeholder-one" };
const body = {
    people: [person, { profile_id: "SyNtHeTiCpRoFiLe0000B2" }],
    fields: ["work_email", "phone"],
};

Deno.test("metix#v1/contact/probe happy (synthetic): bills people answered, whole output", async () => {
    const { result, recorded } = await replay(ID, body, CHAIN);
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // Two asked, one answered: ceil(1 / 25) = 1, and Metix's claim agrees.
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { RESULT: 1 },
    });
    const expected = structuredClone(recorded) as {
        data: { summary: Record<string, Json> };
    };
    delete expected.data.summary.charged_credits;
    delete expected.data.summary.price_version;
    assertEquals(result.output, expected as unknown as Json);
});

Deno.test("metix#v1/contact/probe: blocks of 25 answered, and Metix's receipt wins", async () => {
    const answered = (summary: Record<string, Json>) =>
        replay(ID, body, CHAIN, {
            code: 200,
            msg: "Success probe 26 people",
            data: { items: [], summary },
        });
    // Without a receipt the fold settles: ceil(26 / 25) = 2.
    const folded = await answered({ requested: 30, answered: 26 });
    assertEquals(folded.result.usage, {
        credits: { default: 2 },
        evidence: { RESULT: 26 },
    });
    const claimed = await answered({
        requested: 30,
        answered: 26,
        charged_credits: 1,
    });
    assertEquals(claimed.result.usage.credits, { default: 1 });
    assertEquals(claimed.result.usage.mismatch?.derived, { default: 2 });
});

Deno.test("metix#v1/contact/probe nobody answered: bills 0", async () => {
    const { result } = await replay(ID, body, CHAIN, {
        code: 200,
        msg: "Success probe 0 people",
        data: {
            items: [],
            summary: { requested: 2, answered: 0, charged_credits: 0 },
        },
    });
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test("metix#v1/contact/probe provider error (401): neutral, zero usage", async () => {
    const { result } = await replay(ID, body, "recorded-unauthorized");
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, PROVIDER_UNAVAILABLE);
});

Deno.test("metix#v1/contact/probe: the schema gate", async () => {
    await assertGate(ID, CHAIN, {
        rejected: [
            {},
            { people: [person] },
            { people: Array(51).fill(person), fields: ["phone"] },
            { people: [person], fields: ["fax"] },
            { people: [{ ...person, name: "x" }], fields: ["phone"] },
            // wait_ms belongs to the unlock alone.
            { people: [person], fields: ["phone"], wait_ms: 5000 },
        ],
        passing: [
            { people: Array(50).fill(person), fields: ["phone"] },
            { people: [{ profile_id: "x" }], fields: ["personal_email"] },
        ],
    });
});

Deno.test("metix#v1/contact/probe estimate: blocks of 25 people", async () => {
    const unit = await testSealedUnit(ID);
    for (const [count, credits] of [[1, 1], [25, 1], [26, 2], [50, 2]]) {
        assertEquals(
            await estimateEndpoint(unit, {
                body: { people: Array(count).fill(person), fields: ["phone"] },
            }),
            { credits: { default: credits }, evidence: { RESULT: count } },
        );
    }
});

Deno.test({
    name: "metix#v1/contact/probe live (gated on METIX_CREDENTIALS_API_KEY)",
    ignore: liveSkip("metix"),
    fn: async () => {
        // Probe whoever a search returns, so nobody is named here. Both bill.
        const search = await runEndpoint({
            unit: await testSealedUnit("metix#v1/people/query"),
            input: {
                body: {
                    where: {
                        all: [{ field: "current_title", match: "recruiter" }],
                    },
                    size: 1,
                },
            },
            mode: "live",
        });
        const found = search.output as { data: { profile_ids: string[] } };
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: {
                    people: found.data.profile_ids.map((profile_id) => ({
                        profile_id,
                    })),
                    fields: ["work_email"],
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        // Shape, not amounts: whether anything is on file can change.
        const { data } = result.output as {
            data: { items: Json[]; summary: { answered: number } };
        };
        assertEquals(data.items.length, 1);
        assertEquals(result.usage.evidence.RESULT, data.summary.answered);
        assert(!("charged_credits" in data.summary));
    },
});
