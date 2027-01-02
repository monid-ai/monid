import { assertEquals } from "@std/assert";
import { directTransport, Engine } from "@monid/connector-engine";
import { testBundle, testSealedUnit } from "@shared/testing";

const IDS = [
    "omakase#companies/emails",
    "omakase#companies/enrich",
    "omakase#companies/search",
];

Deno.test("omakase: exactly the three contract endpoints compile", async () => {
    const { endpoints } = await testBundle();
    assertEquals(
        Object.keys(endpoints).filter((id) => id.startsWith("omakase#")).sort(),
        IDS,
    );
});

Deno.test("omakase: the wire request is a GET with the key as a bearer token", async () => {
    const id = "omakase#companies/emails";
    const seen: Request[] = [];
    const loaded = await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (input, init) => {
                seen.push(new Request(input, init));
                return Promise.resolve(
                    Response.json({ emails: [], credits_used: 0 }),
                );
            },
        }),
    }).load(await testSealedUnit(id));
    await loaded.run({
        queryParams: { id: "0000000000000001", type: "general", limit: 5 },
    });
    assertEquals(seen.length, 1);
    assertEquals(seen[0].method, "GET");
    assertEquals(seen[0].headers.get("authorization"), "Bearer test-key");
    const url = new URL(seen[0].url);
    assertEquals(
        url.origin + url.pathname,
        "https://customers.omakasebiz.jp/api/data/v1/companies/emails",
    );
    assertEquals(Object.fromEntries(url.searchParams), {
        id: "0000000000000001",
        type: "general",
        limit: "5",
    });
});
