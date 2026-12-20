import { directTransport } from "@monid/connector-engine";
import type { Json } from "@shared/core";

/** Local hosts can consume deltas immediately while Engine keeps ownership
 * of the final message, receipt and settlement. Never dispatch a new POST
 * on a rendering error. */
export function streamingTransport(
    onChunk: (chunk: Json) => void,
    options: NonNullable<Parameters<typeof directTransport>[0]> = {},
) {
    const send = options.fetch ?? fetch;
    return directTransport({
        ...options,
        fetch: async (url, init) => {
            const res = await send(url, init);
            if (
                !res.ok || !res.body ||
                !res.headers.get("content-type")?.includes("text/event-stream")
            ) return res;
            const decoder = new TextDecoder();
            // This cap applies only to provisional display. Every original
            // byte is forwarded for authoritative validation and settlement.
            const maxEventChars = 1024 * 1024;
            let parts: string[] = [], fields: string[] = [];
            let size = 0, skip = false, hasLine = false, afterCR = false;
            const endLine = () => {
                if (!hasLine) {
                    if (!skip && fields.length) {
                        const value = fields.join("\n").trim();
                        if (value && value !== "[DONE]") {
                            try {
                                onChunk(JSON.parse(value));
                            } catch {
                                /* Provisional rendering cannot fail a paid request. */
                            }
                        }
                    }
                    size = 0;
                    skip = false;
                    fields = [];
                } else if (!skip) {
                    const line = parts.join("");
                    if (line === "data" || line.startsWith("data:")) {
                        fields.push(line.slice(5).replace(/^ /, ""));
                    }
                }
                parts = [];
                hasLine = false;
            };
            const feed = (s: string) => {
                let start = 0;
                for (let i = 0; i < s.length; i++) {
                    const ch = s[i];
                    if (afterCR && ch === "\n") {
                        afterCR = false;
                        start = i + 1;
                        continue;
                    }
                    afterCR = ch === "\r";
                    if (!skip && ++size > maxEventChars) {
                        skip = true;
                        fields = [];
                        parts = [];
                    }
                    if (ch !== "\r" && ch !== "\n") {
                        hasLine = true;
                        continue;
                    }
                    if (!skip && start < i) parts.push(s.slice(start, i));
                    endLine();
                    start = i + 1;
                }
                if (!skip && start < s.length) parts.push(s.slice(start));
            };
            const tap = new TransformStream<Uint8Array, Uint8Array>({
                transform(bytes, controller) {
                    feed(decoder.decode(bytes, { stream: true }));
                    controller.enqueue(bytes);
                },
                flush() {
                    feed(decoder.decode());
                },
            });
            return new Response(res.body.pipeThrough(tap), {
                status: res.status,
                headers: res.headers,
            });
        },
    });
}
