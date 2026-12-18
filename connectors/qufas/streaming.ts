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
            let pending = "";
            const feed = (s: string, final = false) => {
                pending += s;
                const lines = pending.split("\n");
                pending = final ? "" : lines.pop()!;
                for (const line of lines) {
                    if (!line.startsWith("data:")) continue;
                    const value = line.slice(5).trim();
                    if (!value || value === "[DONE]") continue;
                    try {
                        onChunk(JSON.parse(value));
                    } catch {
                        /* The sealed hook validates the complete stream. */
                    }
                }
            };
            const tap = new TransformStream<Uint8Array, Uint8Array>({
                transform(bytes, controller) {
                    feed(decoder.decode(bytes, { stream: true }));
                    controller.enqueue(bytes);
                },
                flush() {
                    feed(decoder.decode(), true);
                },
            });
            return new Response(res.body.pipeThrough(tap), {
                status: res.status,
                headers: res.headers,
            });
        },
    });
}
