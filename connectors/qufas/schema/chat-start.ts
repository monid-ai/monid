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
    const flash = model === "deepseek-v4.1-flash-1017" ||
        model === "deepseek-v4.1-flash-1214";
    let effort = get("reasoning_effort");
    const budget = get("thinking_budget");
    let enabled = get("enable_thinking");
    const tools = get("tools"), choice = get("tool_choice");
    const invalid = (message: string) => ({
        kind: "COMPLETED" as const,
        httpStatus: 400,
        output: { error: { code: "invalid_parameters", message } },
    });
    if (flash) {
        // Mirror the public gateway's precedence without dropping SDK aliases.
        const thinking = get("thinking");
        const mode = typeof thinking === "boolean"
            ? thinking
            : thinking && typeof thinking === "object" && "type" in thinking
            ? thinking.type === "enabled"
            : undefined;
        const reasoning = get("reasoning");
        const levels = [
            effort,
            thinking && typeof thinking === "object" &&
                "reasoning_effort" in thinking
                ? thinking.reasoning_effort
                : undefined,
            reasoning && typeof reasoning === "object" && "effort" in reasoning
                ? reasoning.effort
                : undefined,
        ].filter((v) => v !== undefined);
        if (
            levels.some((v) => v !== levels[0]) ||
            (mode !== undefined && enabled !== undefined && enabled !== mode)
        ) {
            return invalid("Conflicting thinking controls.");
        }
        effort = levels[0];
        // An explicit thinking.type wins over effort, including "none".
        if (mode === false || (mode === true && effort === "none")) {
            effort = undefined;
        }
        enabled = enabled ?? mode;
    }
    const disabled = enabled === false || effort === "none";
    if (effort !== undefined && budget !== undefined) {
        return invalid("Choose a reasoning effort or a thinking budget.");
    }
    if (
        disabled &&
        (enabled === true || budget !== undefined ||
            effort !== undefined && effort !== "none")
    ) return invalid("The selected controls require thinking.");
    if (
        model === "qwen4-max" && disabled &&
        Number(get("max_tokens")) > 131072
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
    if (flash) {
        const messages = get("messages");
        let images = 0, bytes = 0;
        for (const turn of Array.isArray(messages) ? messages : []) {
            const parts = utils.json.optionalGet(turn, "$.content");
            if (!Array.isArray(parts)) continue;
            for (const part of parts) {
                const src = utils.json.optionalGet(part, "$.image_url.url");
                if (typeof src !== "string") continue;
                images++;
                if (src.startsWith("data:")) {
                    const data = src.slice(src.indexOf(",") + 1);
                    const bare = data.replace(/=+$/, "");
                    if (
                        bare.length % 4 === 1 ||
                        data.length - bare.length > 2 ||
                        (bare !== data && data.length % 4 !== 0)
                    ) {
                        return invalid("Invalid inline image encoding.");
                    }
                    bytes += Math.floor(bare.length * 3 / 4);
                }
            }
        }
        if (images > 8 || bytes > 10 * 1024 * 1024) {
            return invalid(
                "Flash accepts at most 8 images and 10 MiB of inline data.",
            );
        }
    }
    const key = get("prompt_cache_key"), session = get("x_session_id");
    if (
        (key !== undefined || session !== undefined) &&
        model !== "deepseek-v4.1-flash-1214"
    ) return invalid("Unsupported cache hints.");
    if (
        key !== undefined &&
        (typeof key !== "string" || !key.trim() || key.length > 256)
    ) return invalid("Invalid prompt_cache_key.");
    const headers: Record<string, string> = {
        ...data.request.headers,
        "Idempotency-Key": data.run.runId,
    };
    let wire = body;
    if (
        body && typeof body === "object" && !Array.isArray(body) &&
        "x_session_id" in body
    ) {
        const { x_session_id, ...rest } = body;
        if (
            typeof x_session_id !== "string" ||
            !/^[\x21-\x7e]{1,256}$/.test(x_session_id)
        ) return invalid("Invalid X-Session-ID.");
        headers["X-Session-ID"] = x_session_id;
        wire = rest;
    }
    const res = await utils.request({ body: wire, headers });
    if (res.status === 429 || res.status === 402 || res.status === 409) {
        return {
            kind: "COMPLETED",
            httpStatus: res.status,
            output: {
                qufas_http_status: res.status,
                code: utils.json.optionalGet(res.body, "$.error.code") ?? null,
                delay: res.headers["retry-after"] ?? null,
                id: res.headers["x-qufas-request-id"] ??
                    res.headers["x-request-id"] ??
                    utils.json.optionalGet(res.body, "$.request_id") ?? null,
            },
        };
    }
    if (res.status < 200 || res.status >= 300) {
        return { kind: "COMPLETED", httpStatus: res.status, output: res.body };
    }
    let requestId: string | undefined = res.headers["x-qufas-request-id"] ??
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
    if (
        utils.json.optionalGet(output, "$.object") === "billing.operation" &&
        utils.json.optionalGet(output, "$.status") === "settled"
    ) {
        fail(
            "This operation was already settled. Check the original receipt. Do not resubmit.",
        );
    }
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
        // Fold data fields at the blank line, including CR-only streams.
        const events = output.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n")
            .split(/\n\n+/);
        events.pop(); // SSE discards an event that has no dispatch boundary.
        for (const block of events) {
            const raw = block.split("\n").filter((line) =>
                line === "data" || line.startsWith("data:")
            )
                .map((line) => line.slice(5).replace(/^ /, "")).join("\n")
                .trim();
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
            ) {
                if (chunk?.error?.code === "operation_pending_review") {
                    fail(
                        "Operation pending review. Check the original receipt. Do not resubmit.",
                    );
                }
                fail("Qufas stream failed");
            }
            if (chunk.id) result.id = chunk.id;
            if (chunk.created) result.created = chunk.created;
            if (chunk.usage) {
                result.usage = chunk.usage;
                if (chunk.choices.length === 0 && requestId === undefined) {
                    const candidate = chunk.metadata?.request_id;
                    if (
                        typeof candidate === "string" &&
                        /^req_[a-z0-9]{1,96}$/.test(candidate)
                    ) {
                        requestId = candidate;
                    }
                }
            }
            const c = chunk.choices[0];
            if (!chunk.choices.length) continue;
            if (!c || typeof c !== "object" || Array.isArray(c)) {
                fail("Invalid stream choice");
            }
            const delta = c.delta ?? {};
            if (
                typeof delta !== "object" || Array.isArray(delta) ||
                [
                    delta.content,
                    delta.reasoning_content,
                    delta.reasoning,
                    c.finish_reason,
                ].some((v) => v != null && typeof v !== "string")
            ) fail("Invalid stream delta");
            if (c.finish_reason) finish = c.finish_reason;
            content += delta.content ?? "";
            reasoning += delta.reasoning_content ?? delta.reasoning ?? "";
            if (
                delta.tool_calls !== undefined &&
                !Array.isArray(delta.tool_calls)
            ) fail("Invalid tool deltas");
            for (const part of delta.tool_calls ?? []) {
                if (
                    !part || typeof part !== "object" || Array.isArray(part) ||
                    (part.id !== undefined && typeof part.id !== "string") ||
                    (part.type !== undefined && part.type !== "function") ||
                    (part.function !== undefined &&
                        (!part.function || typeof part.function !== "object" ||
                            Array.isArray(part.function))) ||
                    [part.function?.name, part.function?.arguments].some((v) =>
                        v !== undefined && typeof v !== "string"
                    )
                ) fail("Invalid tool delta");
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
        // The original GET budget is 15s. Only Flash needs confirmation.
        // Leave the completion in memory while waiting for its own receipt.
        const strict = flash;
        let wait = 0, remaining = 15000;
        for (let attempt = 0; attempt < (strict ? 3 : 1); attempt++) {
            if (wait >= remaining) break;
            if (wait) await utils.sleep(wait);
            const requestMs = strict
                ? Math.min(4500, remaining - wait)
                : remaining;
            remaining -= wait + requestMs;
            wait = (attempt + 1) * 250;
            const receipt = await utils.http({
                method: "GET",
                path: "/v1/generations/" + requestId,
                requestMs,
            }).catch((error) => {
                if (error?.retriable === false) fail("Invalid receipt lookup");
                return undefined;
            });
            if (!receipt) continue;
            if (receipt.status === 200) {
                const r = receipt.body;
                if (
                    utils.json.optionalGet(r, "$.id") !== requestId ||
                    utils.json.optionalGet(r, "$.model") !== model
                ) {
                    fail("Mismatched Qufas generation receipt");
                }
                const status = utils.json.optionalGet(r, "$.status");
                if (status === "failed" || status === "cancelled") break;
                if (status === "completed") {
                    const currency = utils.json.optionalGet(
                        r,
                        "$.cost.currency",
                    );
                    const total = utils.json.optionalGet(r, "$.cost.total");
                    if (currency != null && currency !== "USD") {
                        fail("Unexpected Qufas receipt currency");
                    }
                    if (total != null && currency === "USD") {
                        output = utils.json.merge(output, { cost_usd: total });
                        break;
                    }
                }
            } else if (
                receipt.status !== 408 && receipt.status !== 429 &&
                receipt.status < 500
            ) break;
            // Only retryable errors and pending or incomplete receipts reach here.
            // Apply the same quota and delay rules before scheduling any next GET.
            const code = utils.json.optionalGet(receipt.body, "$.error.code");
            if (
                code === "monthly_spend_limit_exceeded" ||
                code === "budget_exceeded"
            ) break;
            const delay = receipt.headers["retry-after"];
            if (delay !== undefined) {
                const ms = Number(delay) * 1000;
                if (!/^\d+$/.test(delay) || !Number.isSafeInteger(ms)) break;
                wait = Math.max(wait, ms);
            }
        }
    }
    const charged = utils.json.optionalGet(output, "$.cost_usd");
    if (flash && !charged) {
        fail(
            "Missing confirmed Flash debit. Reconcile the original request ID. Do not resubmit the generation.",
        );
    }
    return { kind: "COMPLETED", httpStatus: res.status, output };
};
