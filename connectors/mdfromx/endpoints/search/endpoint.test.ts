import { assertEquals } from "@std/assert";
import { directTransport, Engine } from "@monid/connector-engine";
import { testSealedUnit } from "@shared/testing";
import { testRead } from "../../test-read.ts";

testRead(
    "search",
    { queryParams: { q: "typescript", limit: 2 } },
    { queryParams: { q: "", limit: 2 } },
    "search?q=typescript&limit=2",
    { resource: "search" },
);

Deno.test("mdfromx search resolves the configured key without exposing it in the URL", async () => {
    const name = "MDFROMX_CREDENTIALS_API_KEY";
    const previous = Deno.env.get(name);
    const requests: Request[] = [];
    const engine = new Engine({
        transport: directTransport({
            fetch: (url, init) => {
                requests.push(new Request(url, init));
                return Promise.resolve(Response.json({ posts: [] }));
            },
        }),
    });
    const search = await engine.load(await testSealedUnit("mdfromx#search"));
    try {
        Deno.env.set(name, "test-search-key");
        await search.run({ queryParams: { q: "typescript" } });
        assertEquals(requests.length, 1);
        assertEquals(
            requests[0]!.url,
            "https://mdfromx.com/api/v1/search?q=typescript",
        );
        assertEquals(
            requests[0]!.headers.get("authorization"),
            "Bearer test-search-key",
        );
    } finally {
        if (previous === undefined) Deno.env.delete(name);
        else Deno.env.set(name, previous);
    }
});
