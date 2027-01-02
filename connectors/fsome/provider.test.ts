import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const HERE = fromFileUrl(new URL("./", import.meta.url));
type Body = Record<string, Json>;

/** What each happy fixture draws: written out, not taken from the model. */
const CASES: Record<
    string,
    { pool: string; count: number; input: Body; empty: Body; bad: Body[] }
> = {
    "fsome#contacts/search": {
        "pool": "contacts",
        "count": 1,
        "input": {
            "filters": {
                "job_titles": [
                    "VP of Sales",
                ],
                "levels": [
                    "vp",
                ],
            },
            "limit": 2,
        },
        "empty": {
            "filters": {
                "job_titles": [
                    "VP of Sales",
                ],
                "levels": [
                    "vp",
                ],
            },
            "limit": 2,
        },
        "bad": [
            {
                "filters": {
                    "levels": [
                        "boss",
                    ],
                },
            },
            {
                "filters": {
                    "countries": [
                        "France",
                    ],
                },
            },
            {
                "filters": {},
                "limit": 101,
            },
        ],
    },
    "fsome#companies/search": {
        "pool": "companies",
        "count": 1,
        "input": {
            "filters": {
                "keywords": [
                    "robotics",
                ],
            },
            "limit": 2,
        },
        "empty": {
            "filters": {
                "keywords": [
                    "robotics",
                ],
            },
            "limit": 2,
        },
        "bad": [
            {
                "filters": {
                    "employees": "51-100",
                },
            },
        ],
    },
    "fsome#funding_rounds/search": {
        "pool": "companies",
        "count": 1,
        "input": {
            "filters": {
                "investment_types": [
                    "series_a",
                ],
                "announced_within": "past90",
            },
            "limit": 2,
        },
        "empty": {
            "filters": {
                "investment_types": [
                    "series_a",
                ],
                "announced_within": "past90",
            },
            "limit": 2,
        },
        "bad": [
            {
                "filters": {
                    "announced_within": "past7",
                },
            },
        ],
    },
    "fsome#leadership_changes/search": {
        "pool": "companies",
        "count": 1,
        "input": {
            "filters": {
                "changes": [
                    "joined",
                ],
                "title": "chief revenue",
            },
            "limit": 2,
        },
        "empty": {
            "filters": {
                "changes": [
                    "joined",
                ],
                "title": "chief revenue",
            },
            "limit": 2,
        },
        "bad": [
            {
                "filters": {
                    "changes": [
                        "promoted",
                    ],
                },
            },
        ],
    },
    "fsome#contacts/enrich": {
        "pool": "contacts",
        "count": 1,
        "input": {
            "email": "jane.doe@example.com",
            "allow_empty": true,
        },
        "empty": {
            "email": "nobody@example.com",
            "allow_empty": true,
        },
        "bad": [
            {
                "name": "Jane Doe",
            },
            {},
        ],
    },
    "fsome#companies/enrich": {
        "pool": "companies",
        "count": 1,
        "input": {
            "domain": "example.com",
            "allow_empty": true,
        },
        "empty": {
            "domain": "nobody.example",
            "allow_empty": true,
        },
        "bad": [
            {
                "name": "Example",
            },
        ],
    },
};

const run = async (id: string, body: Body, name: string) => {
    const fixture = await loadFixture(
        `${HERE}endpoints/${
            id.split("#")[1].replaceAll(/[/_]/g, "-")
        }/fixtures/synthetic-${name}.json`,
    );
    const unit = await testSealedUnit(id);
    const result = await runEndpoint({
        unit,
        input: { body },
        mode: "replay",
        fixture,
    });
    return { result, fixture };
};

Deno.test("fsome: the table covers exactly the compiled endpoints", async () => {
    const bundle = await testBundle();
    assertEquals(
        Object.keys(bundle.endpoints).filter((id) => id.startsWith("fsome#"))
            .sort(),
        Object.keys(CASES).sort(),
    );
});

for (const [id, c] of Object.entries(CASES)) {
    Deno.test(`${id}: one credit per record`, async () => {
        const { result, fixture } = await run(id, c.input, "happy");
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        assertEquals(result.output, fixture.calls[0].res.body);
        assertEquals(result.usage, {
            credits: { [c.pool]: c.count },
            evidence: { RESULT: c.count },
        });
    });

    Deno.test(`${id}: nothing found draws nothing`, async () => {
        const { result } = await run(id, c.empty, "empty");
        assertEquals(result.httpStatus, 200);
        assertEquals(result.usage.credits[c.pool] ?? 0, 0);
    });

    Deno.test(`${id}: an error draws nothing`, async () => {
        const { result } = await run(id, c.input, "provider-error");
        assertEquals(result.httpStatus, 401);
        assertEquals(result.isProviderError, true);
        assertEquals(result.usage.credits[c.pool] ?? 0, 0);
    });

    Deno.test(`${id}: a wrong input is refused`, async () => {
        for (const body of c.bad) {
            await assertRejects(
                () => run(id, body, "happy"),
                Error,
                "INVALID_INPUT",
            );
        }
    });
}
