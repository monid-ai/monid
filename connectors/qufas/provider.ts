import { defineProvider, presets } from "@shared/core";

export default defineProvider({
    name: "qufas",
    meta: {
        displayName: "Qufas AI",
        summary:
            "Chat with Qwen, DeepSeek and GLM, create Qwen images, and generate Wan and HappyWan videos.",
        description:
            "Run language and media models through one Qufas API key. Each endpoint pins one model. Text supports JSON and SSE. Images return URLs or base64. The connector polls videos until delivery.",
        homepageUrl: "https://qufas.ai",
        docsUrl: "https://qufas.ai/docs/api-reference",
        categories: ["text-generation", "image-generation", "video-generation"],
        notes: [
            "Use a funded Qufas API key with access to the selected model. Reuse the same Monid run ID when retrying a submission. Media URLs expire, so save the results promptly.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://qufas.ai" },
    timeouts: { requestMs: 610000, runMs: 1800000, pollMs: 10000 },
    usage: {
        credits: { default: { label: "US dollars" } },
        // An inline cost or an ID-matched generation receipt overrides the rate card.
        consolidate: ({ data, utils }) => {
            const raw = utils.json.optionalGet(data.output, "$.cost_usd");
            if (raw === undefined) {
                return { credits: {} as Record<string, number> };
            }
            if (
                !((typeof raw === "number" ||
                    typeof raw === "string" && /^\d+(\.\d+)?$/.test(raw)) &&
                    Number.isFinite(Number(raw)) && Number(raw) > 0)
            ) throw new Error("Invalid Qufas cost receipt");
            return { credits: { default: Number(raw) } };
        },
    },
    lifecycle: {
        start: async ({ data, utils }) => {
            const body = data.input.body ?? {};
            const model = utils.json.get(body, "$.model");
            const get = (key: string) =>
                utils.json.optionalGet(body, "$." + key);
            const invalid = (message: string) => ({
                kind: "COMPLETED" as const,
                httpStatus: 400,
                output: { error: { code: "invalid_parameters", message } },
            });
            if (typeof model !== "string") return invalid("Specify a model.");
            if (model.startsWith("qwen-image")) {
                const size = get("size");
                if (typeof size === "string" && size !== "auto") {
                    const [w, h] = size.split(/[x*]/).map(Number);
                    if (
                        w * h < 512 ** 2 || w * h > 2048 ** 2 || w > 8 * h ||
                        h > 8 * w
                    ) return invalid("Invalid pixel area or aspect ratio.");
                }
                if (get("image") && get("prompt_extend_mode") === "agent") {
                    return invalid("Agent enhancement requires text only.");
                }
            } else {
                const happy = model.startsWith("happywan");
                const four = get("resolution") === "4K",
                    ratio = get("ratio") ?? "adaptive",
                    mode = get("reference_task_type") ?? "auto";
                if (
                    !four &&
                    (get("dynamic_range") === "hdr" || ratio === "UHD" ||
                        ratio === "DCI")
                ) return invalid("HDR, UHD and DCI require 4K.");
                if (four && get("output_format") === "mov") {
                    return invalid("4K requires MP4.");
                }
                const media = get("media");
                const types = Array.isArray(media)
                    ? media.map((m) => utils.json.get(m, "$.type"))
                    : [];
                const count = (type: string) =>
                    types.filter((t) => t === type).length;
                const frames = count("first_frame") + count("last_frame"),
                    videos = count("reference_video"),
                    docs = count("file") + count("link");
                if (
                    count("first_frame") > 1 || count("last_frame") > 1 ||
                    videos > (happy ? 10 : 5) ||
                    count("reference_image") > (happy ? 50 : 10) ||
                    count("reference_audio") > (happy ? 10 : 5)
                ) return invalid("Too many references.");
                if (
                    frames &&
                    (frames !== types.length || four ||
                        (!happy && !count("first_frame")) || mode !== "auto")
                ) return invalid("Invalid frame combination.");
                if (docs > 1 || docs && get("prompt_extend") === false) {
                    return invalid(
                        "Use one document or link with prompt enhancement.",
                    );
                }
                if (
                    mode === "extend" &&
                    (!videos || videos !== types.length || ratio !== "adaptive")
                ) {
                    return invalid(
                        "Extension needs only videos and adaptive ratio.",
                    );
                }
                if (
                    mode === "edit" &&
                    (!videos || ratio !== "adaptive" || get("duration") !== -1)
                ) {
                    return invalid(
                        "Editing needs video, adaptive ratio and automatic duration.",
                    );
                }
                if (mode === "reference" && !types.length) {
                    return invalid("Reference mode needs media.");
                }
                if (videos && !happy && get("duration") === 30) {
                    return invalid("Reserve time for the reference video.");
                }
            }
            const res = await utils.request({
                headers: {
                    ...data.request.headers,
                    "Idempotency-Key": data.run.runId,
                },
            });
            const output = res.body;
            if (res.status < 200 || res.status >= 300) {
                return { kind: "COMPLETED", httpStatus: res.status, output };
            }
            if (utils.json.optionalGet(output, "$.error")) {
                return {
                    kind: "COMPLETED",
                    httpStatus: 502,
                    providerHttpStatus: res.status,
                    output,
                };
            }
            const id = utils.json.get(output, "$.id");
            const status = utils.json.get(output, "$.status");
            if (
                typeof id !== "string" || !/^req_[a-z0-9]{1,96}$/.test(id) ||
                utils.json.get(output, "$.model") !== model
            ) {
                throw Object.assign(new Error("Invalid Qufas job identity"), {
                    retriable: false,
                });
            }
            if (status === "pending" || status === "in_progress") {
                return { kind: "RUNNING", state: { externalRunId: id } };
            }
            return {
                kind: "COMPLETED",
                httpStatus: status === "completed" ? 200 : 502,
                output,
            };
        },
        poll: async ({ data, utils }) => {
            const id = data.lifecycle.state.externalRunId;
            if (!id || !/^req_[a-z0-9]{1,96}$/.test(id)) {
                throw Object.assign(new Error("Invalid Qufas job ID"), {
                    retriable: false,
                });
            }
            const path = data.request.url.endsWith("/videos")
                ? "/v1/videos/"
                : "/v1/images/generations/";
            const res = await utils.http({ method: "GET", path: path + id });
            if (res.status === 408 || res.status === 429 || res.status >= 500) {
                throw new Error("Retry Qufas job lookup: " + res.status);
            }
            const output = res.body;
            if (res.status < 200 || res.status >= 300) {
                return { kind: "COMPLETED", httpStatus: res.status, output };
            }
            if (
                utils.json.get(output, "$.id") !== id ||
                utils.json.get(output, "$.model") !==
                    utils.json.get(data.input.body ?? {}, "$.model")
            ) {
                throw Object.assign(new Error("Mismatched Qufas job receipt"), {
                    retriable: false,
                });
            }
            const status = utils.json.get(output, "$.status");
            if (status === "pending" || status === "in_progress") {
                return { kind: "RUNNING" };
            }
            if (
                status !== "completed" ||
                utils.json.optionalGet(output, "$.error")
            ) {
                return {
                    kind: "COMPLETED",
                    httpStatus: 502,
                    providerHttpStatus: res.status,
                    output,
                };
            }
            return { kind: "COMPLETED", httpStatus: 200, output };
        },
    },
});
