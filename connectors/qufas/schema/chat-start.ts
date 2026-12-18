import type {
    Json,
    LifecycleOutcome,
    TypedLifecycleStartCtx,
} from "@shared/core";

// Monid transports return a complete body. Reconstruct the same message for
// both transports, including streamed function arguments and terminal usage.
export const chatStart = async (
    { data, utils }: TypedLifecycleStartCtx<unknown>,
): Promise<LifecycleOutcome> => {
    const body = data.input.body as Json;
    const get = (key: string) => utils.json.optionalGet(body, "$." + key);
    const model = get("model");
    const effort = get("reasoning_effort");
    const budget = get("thinking_budget");
    const disabled = get("enable_thinking") === false || effort === "none";
    const tools = get("tools"), choice = get("tool_choice");
    const invalid = (message: string) => ({
        kind: "COMPLETED" as const,
        httpStatus: 400,
        output: { error: { code: "invalid_parameters", message } },
    });
    if (effort !== undefined && budget !== undefined) {
        return invalid("Choose a reasoning effort or a thinking budget.");
    }
    if (
        disabled &&
        (get("enable_thinking") === true || budget !== undefined ||
            effort !== undefined && effort !== "none")
    ) return invalid("The selected controls require thinking.");
    if (
        model === "qwen4-max" && disabled &&
        utils.json.num(body, "$.max_tokens") > 131072
    ) return invalid("Standard mode allows at most 131072 output tokens.");
    if (
        (get("parallel_tool_calls") || choice && choice !== "none") &&
        !Array.isArray(tools)
    ) return invalid("Declare a tool before selecting it.");
    if (
        typeof choice === "object" && choice && Array.isArray(tools) &&
        !tools.some((t) =>
            utils.json.get(t, "$.function.name") ===
                utils.json.get(choice, "$.function.name")
        )
    ) return invalid("Select a declared function.");
    if (get("tool_stream") && !get("stream")) {
        return invalid("tool_stream requires stream.");
    }
    const res = await utils.request({
        headers: { ...data.request.headers, "Idempotency-Key": data.run.runId },
    });
    if (res.status < 200 || res.status >= 300) {
        return { kind: "COMPLETED", httpStatus: res.status, output: res.body };
    }
    const requestId = res.headers["x-qufas-request-id"] ??
        res.headers["x-request-id"];
    let output = res.body;
    const fail = (message: string): never => {
        throw Object.assign(
            new Error(
                message +
                    (requestId && /^req_[a-z0-9]{1,96}$/.test(requestId)
                        ? " (" + requestId + ")"
                        : ""),
            ),
            { retriable: false },
        );
    };
    if (get("stream") === true && typeof output === "string") {
        let done = false, finish = "", content = "", reasoning = "";
        const calls: {
            id: string;
            type: string;
            function: { name: string; arguments: string };
        }[] = [];
        const result: Record<string, Json> = {
            object: "chat.completion",
            model: model!,
        };
        for (const line of output.split(/\r?\n/)) {
            if (!line.startsWith("data:")) continue;
            const raw = line.slice(5).trim();
            if (!raw) continue;
            if (done) fail("Unexpected data after SSE completion");
            if (raw === "[DONE]") {
                done = true;
                continue;
            }
            let chunk;
            try {
                chunk = JSON.parse(raw);
            } catch {
                fail("Invalid SSE JSON");
            }
            if (
                !chunk || chunk.error || !Array.isArray(chunk.choices) ||
                chunk.choices.length > 1
            ) fail("Qufas stream failed");
            if (chunk.id) result.id = chunk.id;
            if (chunk.created) result.created = chunk.created;
            if (chunk.usage) result.usage = chunk.usage;
            const c = chunk.choices[0];
            if (!c) continue;
            const delta = c.delta ?? {};
            if (c.finish_reason) finish = c.finish_reason;
            content += delta.content ?? "";
            reasoning += delta.reasoning_content ?? delta.reasoning ?? "";
            for (const part of delta.tool_calls ?? []) {
                const index = part.index;
                if (
                    !Number.isInteger(index) || index < 0 ||
                    index > calls.length
                ) fail("Invalid tool index");
                const call = calls[index] ??= {
                    id: "",
                    type: "function",
                    function: { name: "", arguments: "" },
                };
                if (part.id) call.id = part.id;
                call.function.name += part.function?.name ?? "";
                call.function.arguments += part.function?.arguments ?? "";
            }
        }
        if (
            !done || !finish || !result.usage ||
            calls.some((c) => !c.id || !c.function.name)
        ) fail("Incomplete Qufas stream");
        const message: Record<string, Json> = {
            role: "assistant",
            content: content || null,
        };
        if (reasoning) message.reasoning_content = reasoning;
        if (calls.length) message.tool_calls = calls;
        result.choices = [{ index: 0, message, finish_reason: finish }];
        output = result;
    }
    if (utils.json.optionalGet(output, "$.error")) {
        return {
            kind: "COMPLETED",
            httpStatus: 502,
            providerHttpStatus: res.status,
            output,
        };
    }
    const msg = utils.json.optionalGet(output, "$.choices[0].message");
    if (
        !msg || typeof msg !== "object" || Array.isArray(msg) ||
        !(typeof msg.content === "string" ||
            typeof msg.reasoning_content === "string" ||
            Array.isArray(msg.tool_calls) && msg.tool_calls.length)
    ) fail("Missing Qufas assistant message");
    if (requestId) {
        output = utils.json.merge(output, { qufas_request_id: requestId });
    }
    // The actual debit is attached to this exact request, including custom prices.
    // A read failure must never retry a paid completion.
    if (
        !utils.json.optionalGet(output, "$.cost_usd") && requestId &&
        /^req_[a-z0-9]{1,96}$/.test(requestId)
    ) {
        const receipt = await utils.http({
            method: "GET",
            path: "/v1/generations/" + requestId,
            requestMs: 15000,
        }).catch(() => undefined);
        if (receipt?.status === 200) {
            const r = receipt.body;
            if (
                utils.json.optionalGet(r, "$.id") !== requestId ||
                utils.json.optionalGet(r, "$.model") !== model
            ) fail("Mismatched Qufas generation receipt");
            const total = utils.json.optionalGet(r, "$.cost.total");
            if (
                utils.json.optionalGet(r, "$.status") === "completed" &&
                utils.json.optionalGet(r, "$.cost.currency") === "USD" &&
                total != null
            ) output = utils.json.merge(output, { cost_usd: total });
        }
    }
    const charged = utils.json.optionalGet(output, "$.cost_usd");
    if (model === "deepseek-v4.1-flash-1017" && !charged) {
        fail(
            "Missing confirmed Flash 1017 debit. Check the original request ID before retrying.",
        );
    }
    return { kind: "COMPLETED", httpStatus: res.status, output };
};
