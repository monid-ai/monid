import { assert, assertEquals } from "@std/assert";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { assertGate, PROVIDER_UNAVAILABLE, replay } from "../../test-data.ts";

const ID = "metix#v1/contact/unlock";
const CHAIN = "synthetic-contact-unlock-ok";
const person = { linkedin_url: "https://www.linkedin.com/in/placeholder-one" };
const body = {
    people: [
        person,
        { profile_id: "SyNtHeTiCpRoFiLe0000B2" },
        { linkedin_url: "https://www.linkedin.com/company/example" },
    ],
    fields: ["personal_email", "work_email", "phone"],
};

/** What a caller sees: the recorded body without Metix's billing marks. */
function presented(recorded: Json): Json {
    const marks = [
        "charged_credits",
        "charge_note",
        "first_unlocked_at",
        "rate",
        "price_version",
    ];
    const strip = (value: Json): Json =>
        Array.isArray(value)
            ? value.map(strip)
            : value !== null && typeof value === "object"
            ? Object.fromEntries(
                Object.entries(value)
                    .filter(([key]) => !marks.includes(key))
                    .map(([key, inner]) => [key, strip(inner)]),
            )
            : value;
    return { ...strip(recorded) as Record<string, Json>, msg: "ok" };
}

Deno.test("metix#v1/contact/unlock happy (synthetic): bills charged values only, whole output", async () => {
    const { result, recorded } = await replay(ID, body, CHAIN);
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // Four values came back found, and one work email of them was free
    // inside the 30-day window: 8 + 3 + 15 = 26, which is also Metix's own
    // claim, so no mismatch is recorded.
    assertEquals(result.usage, {
        credits: { default: 26 },
        evidence: { personal_email: 1, work_email: 1, phone: 1 },
    });
    assertEquals(result.output, presented(recorded));
});

Deno.test("metix#v1/contact/unlock: neither the charge nor an earlier caller's lookup is visible", async () => {
    const { result } = await replay(ID, body, CHAIN);
    const text = JSON.stringify(result.output);
    for (
        const hidden of [
            "credits",
            "already_unlocked",
            "first_unlocked_at",
            "rate",
            "usage-pricing",
        ]
    ) {
        assert(!text.includes(hidden), hidden);
    }
    // The values themselves, the free one included, all came through.
    for (
        const value of [
            "one@example.org",
            "one@example.com",
            "two@example.com",
            "+12025550100",
        ]
    ) {
        assert(text.includes(value), value);
    }
});

Deno.test("metix#v1/contact/unlock repeat inside 30 days: the value comes back and bills 0", async () => {
    const { result } = await replay(
        ID,
        { people: [person], fields: ["work_email"] },
        CHAIN,
        {
            code: 200,
            msg: "Success unlock 0 credits",
            data: {
                items: [{
                    input: person,
                    status: "ok",
                    fields: {
                        work_email: {
                            status: "found",
                            value: "one@example.com",
                            charged_credits: 0,
                            charge_note: "already_unlocked",
                        },
                    },
                }],
                summary: { requested: 1, charged_credits: 0 },
            },
        },
    );
    // A zero claim is pruned and the fold takes over. Counting found values
    // instead of charged ones would settle 3 here.
    assertEquals(result.usage, {
        credits: {},
        evidence: { personal_email: 0, work_email: 0, phone: 0 },
    });
});

Deno.test("metix#v1/contact/unlock nothing found: bills 0", async () => {
    const { result } = await replay(
        ID,
        { people: [person], fields: ["phone"] },
        CHAIN,
        {
            code: 200,
            msg: "Success unlock 0 credits",
            data: {
                items: [{
                    input: person,
                    status: "ok",
                    fields: { phone: { status: "pending" } },
                }],
                summary: { requested: 1, found: {}, charged_credits: 0 },
            },
        },
    );
    assertEquals(result.usage.credits, {});
});

Deno.test("metix#v1/contact/unlock: Metix's receipt wins over the fold, and the gap is recorded", async () => {
    const { recorded } = await replay(ID, body, CHAIN);
    const answer = structuredClone(recorded) as {
        data: { summary: Record<string, Json> };
    };
    answer.data.summary.charged_credits = 20;
    const { result } = await replay(ID, body, CHAIN, answer as unknown as Json);
    assertEquals(result.usage.credits, { default: 20 });
    assertEquals(result.usage.mismatch?.derived, { default: 26 });
});

Deno.test("metix#v1/contact/unlock without a receipt: the per-field charges settle it", async () => {
    const { recorded } = await replay(ID, body, CHAIN);
    const answer = structuredClone(recorded) as {
        data: { summary: Record<string, Json> };
    };
    delete answer.data.summary.charged_credits;
    const { result } = await replay(ID, body, CHAIN, answer as unknown as Json);
    assertEquals(result.usage.credits, { default: 26 });
});

Deno.test("metix#v1/contact/unlock provider error (401): neutral, zero usage", async () => {
    const { result } = await replay(ID, body, "recorded-unauthorized");
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, PROVIDER_UNAVAILABLE);
});

Deno.test("metix#v1/contact/unlock: the schema gate", async () => {
    await assertGate(ID, CHAIN, {
        rejected: [
            {},
            { people: [person] },
            { people: [], fields: ["phone"] },
            { people: Array(26).fill(person), fields: ["phone"] },
            { people: [person], fields: [] },
            // Each kind is a billed line, so an unknown one cannot be priced.
            { people: [person], fields: ["fax"] },
            { people: [{ url: "x" }], fields: ["phone"] },
            { people: [person], fields: ["phone"], wait_ms: 999 },
            { people: [person], fields: ["phone"], wait_ms: 30001 },
            { people: [person], fields: ["phone"], wait: 5000 },
        ],
        passing: [
            { people: Array(25).fill(person), fields: ["phone"] },
            { people: [person], fields: ["phone"], wait_ms: 1000 },
            { people: [person], fields: ["phone"], wait_ms: null },
        ],
    });
});

Deno.test("metix#v1/contact/unlock estimate: every requested kind found for every person", async () => {
    const unit = await testSealedUnit(ID);
    const people = Array(25).fill(person);
    assertEquals(
        await estimateEndpoint(unit, {
            body: { people, fields: ["personal_email", "work_email", "phone"] },
        }),
        {
            credits: { default: 650 },
            evidence: { personal_email: 25, work_email: 25, phone: 25 },
        },
    );
    // A kind that was not asked for, or was asked for twice, adds nothing.
    assertEquals(
        await estimateEndpoint(unit, {
            body: { people: [person], fields: ["work_email", "work_email"] },
        }),
        {
            credits: { default: 3 },
            evidence: { personal_email: 0, work_email: 1, phone: 0 },
        },
    );
});

Deno.test({
    name: "metix#v1/contact/unlock live (gated on METIX_CREDENTIALS_API_KEY)",
    ignore: liveSkip("metix"),
    fn: async () => {
        // A company page is refused per item, so the live shape is checked
        // without buying anyone's contact details.
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: {
                    people: [{
                        linkedin_url: "https://www.linkedin.com/company/google",
                    }],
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
        const { data } = result.output as {
            data: { items: { status: string }[] };
        };
        assertEquals(data.items.map((item) => item.status), [
            "unsupported_linkedin_url",
        ]);
    },
});
