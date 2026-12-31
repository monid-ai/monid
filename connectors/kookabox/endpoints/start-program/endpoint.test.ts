import { assertEquals, assertMatch } from "@std/assert";
import {
    answer,
    assertGated,
    assertInvalid,
    assertProviderError,
    FREE,
    ID,
    liveMissingBox,
    pathParams,
    run,
} from "../../test-support.ts";

const input = { pathParams, body: { command: "id" } };
const path = `/boxes/${ID}/programs`;

Deno.test("kookabox#start-program: answers with the program's id", async () => {
    const result = await run("start-program", {
        pathParams,
        body: { command: "echo ready; sleep 4; echo done" },
    }, "start-program");
    assertMatch((result.output as { id: string }).id, /^prg_[a-f0-9]{12}$/);
    assertEquals(result.usage, FREE);
});

Deno.test("kookabox#start-program: provider error", () =>
    assertProviderError("start-program", input, "POST", path));

Deno.test("kookabox#start-program: another workspace's box", () =>
    assertGated("start-program", input));

Deno.test("kookabox#start-program: at most a day", async () => {
    const timed = (timeout_seconds: number) => ({
        pathParams,
        body: { command: "id", timeout_seconds },
    });
    await assertInvalid("start-program", timed(86401));
    const result = await run(
        "start-program",
        timed(86400),
        answer("POST", path, 201, {}, timed(86400).body),
    );
    assertEquals(result.httpStatus, 201);
});

liveMissingBox("start-program", { body: { command: "id" } });
