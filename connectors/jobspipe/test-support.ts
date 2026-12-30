import type { Json, RunInput } from "@shared/core";
import { testSealedUnit } from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

/**
 * The JSON body one run of `id` puts on the wire, for the `toRequest`
 * fills and caps a replay cannot see (replay matches method and URL only;
 * the exa wire-test shape). JobsPipe answers `response` with a 200.
 */
export async function sentBody(
    id: string,
    input: RunInput,
    response: Json,
): Promise<unknown> {
    const sent: unknown[] = [];
    const loaded = await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (_url, init) => {
                sent.push(JSON.parse(String(init?.body)));
                return Promise.resolve(Response.json(response));
            },
        }),
    }).load(await testSealedUnit(id));
    await loaded.run(input);
    if (sent.length !== 1) {
        throw new Error(`${id}: expected one call, got ${sent.length}`);
    }
    return sent[0];
}
