import { runEndpoint, testSealedUnit } from "@shared/testing";

/** A company id for the live tests, from the free search: ids are opaque,
 *  so none is written down here. */
export async function liveCompanyId(): Promise<string> {
    const { output } = await runEndpoint({
        unit: await testSealedUnit("omakase#companies/search"),
        input: { queryParams: { prefecture: "13", limit: 1 } },
        mode: "live",
    });
    const id = (output as { companies?: { id: string }[] }).companies?.[0]?.id;
    if (id === undefined) {
        throw new Error("omakase live: the search returned no company");
    }
    return id;
}
