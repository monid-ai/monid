import { assertEquals } from "@std/assert";
import {
    answer,
    assertGated,
    assertInvalid,
    assertLateFailure,
    assertProviderError,
    FREE,
    ID,
    liveMissingBox,
    pathParams,
    run,
} from "../../test-support.ts";

const input = { pathParams, body: { command: "id" } };

Deno.test("kookabox#run-command: a failing command is an answer", async () => {
    const result = await run("run-command", {
        pathParams,
        body: { command: "python3 --version; echo oops >&2; exit 3" },
    }, "run-command");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.output, {
        exit_code: 3,
        stdout: "Python 3.12.3\n",
        stderr: "oops\n",
        timed_out: false,
    });
    assertEquals(result.usage, FREE);
});

Deno.test("kookabox#run-command: provider error", () =>
    assertProviderError("run-command", input, "POST", `/boxes/${ID}/exec`));

Deno.test("kookabox#run-command: a failure inside a 200 is an error", () =>
    assertLateFailure("run-command", input));

Deno.test("kookabox#run-command: another workspace's box", () =>
    assertGated("run-command", input));

Deno.test("kookabox#run-command: at most 90 seconds", async () => {
    const timed = (timeout_seconds: number) => ({
        pathParams,
        body: { command: "id", timeout_seconds },
    });
    await assertInvalid("run-command", timed(91));
    const result = await run(
        "run-command",
        timed(90),
        answer(
            "POST",
            `/boxes/${ID}/exec`,
            200,
            { exit_code: 0 },
            timed(90).body,
        ),
    );
    assertEquals(result.httpStatus, 200);
});

liveMissingBox("run-command", { body: { command: "id" } });
