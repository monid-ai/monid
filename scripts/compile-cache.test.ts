import { assertEquals } from "@std/assert";
import { compileToOutput } from "./lib.ts";

Deno.test("catalog cache hits respect the requested metadata mode", async () => {
    const dir = await Deno.makeTempDir();
    try {
        for (
            const [frozenMeta, hit] of [
                [false, false],
                [true, false],
                [true, true],
                [false, false],
                [false, true],
            ] as const
        ) {
            const { bundle, cacheHit, outputPath } = await compileToOutput(
                { frozenMeta },
                dir,
            );
            assertEquals(cacheHit, hit);
            assertEquals(bundle.catalogVersion === "0.0.0-frozen", frozenMeta);
            assertEquals(
                bundle.generatedAt === "1970-01-01T00:00:00.000Z",
                frozenMeta,
            );
            assertEquals(
                JSON.parse(await Deno.readTextFile(outputPath)).generatedAt,
                bundle.generatedAt,
            );
        }
    } finally {
        await Deno.remove(dir, { recursive: true });
    }
});
