import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, OwnedResource, RunInput } from "@shared/core";
import {
    type Fixture,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const fixtures = fromFileUrl(new URL("./fixtures/", import.meta.url));
const ID = "a1b2c3d4e5f6";
const ROW: OwnedResource = {
    resource: "kookabox/box",
    externalId: ID,
    data: { created_at: 1798472393 },
};
const pathParams = { box_id: ID };

const run = async (
    endpoint: string,
    input: RunInput,
    fixture?: string | Fixture,
    resources: OwnedResource[] = [ROW],
) => await runEndpoint({
    unit: await testSealedUnit("kookabox#" + endpoint),
    input,
    mode: "replay",
    ...(fixture === undefined ? {} : {
        fixture: typeof fixture === "string"
            ? await loadFixture(`${fixtures}${fixture}.json`)
            : fixture,
    }),
    resources,
});

const answer = (
    method: string,
    path: string,
    status: number,
    body: Json,
    sent?: Json,
): Fixture => ({
    name: "inline",
    calls: [{
        req: {
            method,
            url: "{{request.origin}}/v1" + path,
            ...(sent === undefined ? {} : { body: sent }),
        },
        res: { status, body },
    }],
} as Fixture);

const FREE = { credits: {}, evidence: {} };

Deno.test("kookabox#list-images: the images pass through", async () => {
    const result = await run("list-images", {}, "list-images");
    assertEquals(result.httpStatus, 200);
    const { data } = result.output as { data: { name: string }[] };
    assertEquals(data[0].name, "base");
    assertEquals(result.usage, FREE);
});

Deno.test("kookabox#create-box: records the box, sleeps by default, hides the account", async () => {
    // the fixture's request body holds sleep_after_seconds: 900
    const result = await run(
        "create-box",
        { body: { name: "demo", resources: { cpu: 0.5, memory_mb: 512 } } },
        "create-box",
        [],
    );
    assertEquals(result.httpStatus, 201);
    assertEquals(result.usage, FREE);
    const seed = result.resources?.provisions?.[0];
    assertEquals(seed?.externalId, ID);
    assertEquals(seed?.identifier, "demo");
    assertEquals(seed?.data, {
        name: "demo",
        image: "base",
        cpu: 0.5,
        memory_mb: 512,
        preview_url_template: `https://{port}-${ID}.kookabox.app/`,
        created_at: 1798472393,
    });
    const box = result.output as Record<string, Json>;
    assertEquals(box.id, ID);
    assert(!("created_by" in box));
    assert(!JSON.stringify(box).includes("Account Owner"));
});

Deno.test("kookabox#create-box: a 201 without an id is an error, never nothing made", async () => {
    await assertRejects(() =>
        run(
            "create-box",
            { body: {} },
            answer("POST", "/boxes", 201, { object: "box" }),
            [],
        )
    );
});

Deno.test("kookabox#create-box: refusals keep the account's facts to themselves", async () => {
    const refusals: [number, string, string][] = [
        [401, "unauthorized", "provider_unavailable"],
        [402, "top_up_required", "provider_unavailable"],
        [402, "card_required", "provider_unavailable"],
        [403, "account_limit", "at_capacity"],
        [409, "machine_full", "at_capacity"],
        [429, "rate_limited", "rate_limited"],
    ];
    for (const [status, code, expected] of refusals) {
        const result = await run(
            "create-box",
            { body: {} },
            answer("POST", "/boxes", status, {
                error: { code, message: "SECRET account fact" },
            }),
            [],
        );
        assertEquals(result.httpStatus, status);
        assertEquals(result.isProviderError, true);
        assertEquals(result.usage, FREE);
        assertEquals(result.resources?.provisions ?? [], []);
        assertEquals((result.output as { error: string }).error, expected);
        assert(!JSON.stringify(result.output).includes("SECRET"));
    }
});

Deno.test("kookabox#create-box: other errors say what KookaBox said", async () => {
    const error = { code: "invalid_request", message: "No such image." };
    const result = await run(
        "create-box",
        { body: { image: "nope" } },
        answer("POST", "/boxes", 400, { error }),
        [],
    );
    assertEquals(result.output, {
        error: "invalid_request",
        message: "No such image.",
        raw: { error },
    });
    const odd = await run(
        "create-box",
        { body: {} },
        answer("POST", "/boxes", 502, "<html>"),
        [],
    );
    assertEquals(
        (odd.output as { error: string }).error,
        "provider_error",
    );
});

Deno.test("kookabox#get-box: status and cost, without the account", async () => {
    const result = await run("get-box", { pathParams }, "get-box");
    const box = result.output as Record<string, Json>;
    assertEquals(box.status, "running");
    assertEquals(box.price_per_hour, 0.007128);
    assert(!("created_by" in box));
});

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

Deno.test("kookabox programs: start, read while running, read the end", async () => {
    const started = await run("start-program", {
        pathParams,
        body: { command: "echo ready; sleep 4; echo done" },
    }, "start-program");
    const program_id = (started.output as { id: string }).id;
    const read = async (fixture: string, cursor?: string) =>
        (await run("read-program", {
            pathParams: { ...pathParams, program_id },
            ...(cursor === undefined ? {} : { queryParams: { cursor } }),
        }, fixture)).output;
    assertEquals(await read("read-program-running"), {
        status: "running",
        exit_code: null,
        ended_by: null,
        stdout: "ready\n",
        stderr: "",
        skipped_bytes: 0,
        cursor: "6",
    });
    assertEquals(await read("read-program-ended", "6"), {
        status: "ended",
        exit_code: 0,
        ended_by: "itself",
        stdout: "done\n",
        stderr: "",
        skipped_bytes: 0,
        cursor: "11",
    });
});

Deno.test("kookabox#read-program: skipped output, stderr and a broken answer", async () => {
    const program_id = "prg_a60e3c4446aa";
    const read = (body: Json) =>
        run(
            "read-program",
            { pathParams: { ...pathParams, program_id } },
            answer(
                "GET",
                `/boxes/${ID}/programs/${program_id}/output`,
                200,
                body,
            ),
        );
    const result = await read(
        '{"type":"ping"}\n{"type":"skipped","bytes":7,"cursor":"7"}\n' +
            '{"type":"stderr","data":"bad","cursor":"10"}\n',
    );
    assertEquals(result.output, {
        status: "incomplete",
        exit_code: null,
        ended_by: null,
        stdout: "",
        stderr: "bad",
        skipped_bytes: 7,
        cursor: "10",
    });
    await assertRejects(() => read({ type: "ping" }));
});

Deno.test("kookabox#write-file: the content is one quoted word, the path a variable", async () => {
    const script = (write: string) =>
        'set -e; case "$MONID_PATH" in /*) ;; ' +
        '*) MONID_PATH="/workspace/$MONID_PATH";; esac; ' +
        'mkdir -p "$(dirname "$MONID_PATH")"; ' + write +
        ' "$MONID_PATH"; stat -c %s "$MONID_PATH"';
    const write = (body: Record<string, Json>, sent: string, res: Json) =>
        run(
            "write-file",
            { pathParams, body },
            answer("POST", `/boxes/${ID}/exec`, 200, res, {
                command: script(sent),
                env: { MONID_PATH: body.path },
            }),
        );
    const ok = await write(
        { path: "a.txt", content: "it's $(id)" },
        `printf %s 'it'\\''s $(id)' >`,
        { exit_code: 0, stdout: "10\n", stderr: "", timed_out: false },
    );
    assertEquals(ok.output, { written: true, size: 10 });
    const refused = await write(
        { path: "/etc/x", content: "AP8Q", encoding: "base64", append: true },
        "printf %s 'AP8Q' | base64 -d >>",
        {
            exit_code: 2,
            stdout: "",
            stderr: "Permission denied",
            timed_out: false,
        },
    );
    assertEquals(refused.output, {
        written: false,
        message: "Permission denied",
    });
});

Deno.test("kookabox#read-file: content, size and a file that isn't there", async () => {
    const read = async (body: Record<string, Json>, res: Json) =>
        (await run(
            "read-file",
            { pathParams, body },
            answer("POST", `/boxes/${ID}/exec`, 200, res),
        )).output;
    assertEquals(
        await read({ path: "a.json" }, {
            exit_code: 0,
            stdout: '{"a": 1}',
            stderr: "100000 8\n",
            timed_out: false,
        }),
        { found: true, content: '{"a": 1}', size: 8, truncated: false },
    );
    assertEquals(
        await read({ path: "b", encoding: "base64", max_bytes: 3 }, {
            exit_code: 0,
            stdout: "AP8Q",
            stderr: "3 9\n",
            timed_out: false,
        }),
        { found: true, content: "AP8Q", size: 9, truncated: true },
    );
    assertEquals(
        await read({ path: "c" }, {
            exit_code: 1,
            stdout: "",
            stderr: "There is no readable file at this path.\n",
            timed_out: false,
        }),
        { found: false, message: "There is no readable file at this path." },
    );
});

Deno.test("kookabox#delete-box: acknowledges and leaves the delete to the host", async () => {
    // no fixture: a call to KookaBox would fail the test
    const result = await run("delete-box", { pathParams });
    assertEquals(result.httpStatus, 202);
    assertEquals(result.resources?.releases?.[0].externalId, ID);
});

Deno.test("kookabox: a box of another workspace is a 404, nothing sent", async () => {
    const program_id = "prg_a60e3c4446aa";
    const calls: [string, RunInput][] = [
        ["get-box", { pathParams }],
        ["run-command", { pathParams, body: { command: "id" } }],
        ["start-program", { pathParams, body: { command: "id" } }],
        ["read-program", { pathParams: { ...pathParams, program_id } }],
        ["write-file", { pathParams, body: { path: "a", content: "" } }],
        ["read-file", { pathParams, body: { path: "a" } }],
        ["delete-box", { pathParams }],
    ];
    for (const [endpoint, input] of calls) {
        const result = await run(endpoint, input, undefined, []);
        assertEquals(result.httpStatus, 404, endpoint);
        assertEquals(result.usage, FREE);
    }
});

Deno.test("kookabox: the schema gates", async () => {
    const refused: [string, RunInput][] = [
        ["create-box", { body: { sleep_after_seconds: 0 } }],
        ["create-box", { body: { snapshot: "snap_a1b2c3d4e5f6" } }],
        ["create-box", { body: { resources: { cpu: 2 } } }],
        ["create-box", { body: { resources: { memory_mb: 2048 } } }],
        ["create-box", { body: { resources: { disk_mb: 2048 } } }],
        ["get-box", { pathParams: { box_id: "../balance" } }],
        ["run-command", {
            pathParams,
            body: { command: "id", timeout_seconds: 91 },
        }],
        ["write-file", {
            pathParams,
            body: { path: "a", content: "x".repeat(30_001) },
        }],
    ];
    for (const [endpoint, input] of refused) {
        await assertRejects(
            () => run(endpoint, input),
            Error,
            "INVALID_INPUT",
        );
    }
});

Deno.test({
    name:
        "kookabox live: the images, and a box that isn't there (spends nothing)",
    ignore: liveSkip("kookabox"),
    fn: async () => {
        const images = await runEndpoint({
            unit: await testSealedUnit("kookabox#list-images"),
            input: {},
            mode: "live",
        });
        assertEquals(images.httpStatus, 200);
        const box = await runEndpoint({
            unit: await testSealedUnit("kookabox#get-box"),
            input: { pathParams: { box_id: "000000000000" } },
            mode: "live",
            resources: [{ ...ROW, externalId: "000000000000" }],
        });
        assertEquals(box.httpStatus, 404);
    },
});
