import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { z } from "zod";

export function tool(
    name: string,
    description: string,
    write: boolean,
    args: z.ZodObject,
) {
    const displayName = name.split("_").map((part) =>
        part[0].toUpperCase() + part.slice(1)
    ).join(" ");
    return defineEndpoint({
        endpoint: "/" + name,
        meta: {
            displayName,
            summary: description.split(". ")[0].split("\n")[0],
            description,
            categories: [
                "linkedin",
                "instagram",
                "twitter",
                "tiktok",
                "youtube",
                "facebook",
            ],
            notes: [
                write
                    ? "Requires write access to the connected project."
                    : "Read-only operation.",
            ],
        },
        request: {
            method: "POST",
            path: "/mcp",
            headers: {
                "x-tool": name,
                "x-permission": write ? "write" : "read",
            },
        },
        input: {
            schema: {
                body: z.strictObject({
                    connectionId: z.string().min(1).describe(
                        "ID of the workspace's PostPeer connection.",
                    ),
                    arguments: args as z.ZodType<Json>,
                }),
                queryParams: z.strictObject({}),
                pathParams: z.strictObject({}),
            },
        },
        resources: {
            uses: [{
                id: "postpeer/connection",
                key: "$.body.connectionId",
                as: "connection",
            }],
        },
        usage: { model: { kind: UsageModelKind.FREE } },
        lifecycle: {
            start: async ({ data, utils }) => {
                const connection = data.resources?.connection;
                const name = data.request.headers?.["x-tool"];
                if (
                    !connection || !name ||
                    (data.request.headers?.["x-permission"] !== "read" &&
                        utils.json.optionalGet(connection.data, "$.write") !==
                            true)
                ) {
                    return {
                        kind: "COMPLETED",
                        httpStatus: 403,
                        output: { message: "PostPeer permission denied" },
                    };
                }
                const res = await utils.request({
                    headers: { "x-postpeer-connection": connection.externalId },
                    body: {
                        jsonrpc: "2.0",
                        id: 1,
                        method: "tools/call",
                        params: { name, arguments: data.input.body.arguments },
                    },
                });
                if (res.status !== 200) {
                    return {
                        kind: "COMPLETED",
                        httpStatus: res.status,
                        output: res.body,
                    };
                }
                // Streamable HTTP returns JSON or SSE. Ignore progress events and
                // accept only the reply to this stateless request.
                const frames = typeof res.body === "string"
                    ? res.body.replaceAll("\r\n", "\n").split("\n\n").map(
                        (frame) =>
                            frame.split("\n").filter((line) =>
                                line.startsWith("data:")
                            ).map((line) => line.slice(5).trimStart()).join(
                                "\n",
                            ),
                    ).filter(Boolean)
                    : [res.body];
                for (const frame of frames) {
                    let msg;
                    try {
                        msg = typeof frame === "string"
                            ? JSON.parse(frame)
                            : frame;
                    } catch {
                        continue;
                    }
                    if (msg?.jsonrpc !== "2.0" || msg.id !== 1) continue;
                    if (msg.error) {
                        return {
                            kind: "COMPLETED",
                            httpStatus: 400,
                            output: {
                                message: msg.error.message || "MCP error",
                            },
                        };
                    }
                    const text = msg.result?.content?.[0]?.text;
                    if (typeof text !== "string") break;
                    let output;
                    try {
                        output = JSON.parse(text);
                    } catch {
                        output = { message: text };
                    }
                    const status = output?._httpStatus;
                    return {
                        kind: "COMPLETED",
                        httpStatus: msg.result.isError
                            ? (Number.isInteger(status) && status >= 400 &&
                                    status < 600
                                ? status
                                : 400)
                            : 200,
                        output,
                    };
                }
                return {
                    kind: "COMPLETED",
                    httpStatus: 502,
                    output: { message: "Missing PostPeer MCP response" },
                };
            },
        },
    });
}
