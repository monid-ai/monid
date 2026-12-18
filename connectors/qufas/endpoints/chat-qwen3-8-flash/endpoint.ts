import { chat } from "../../schema/chat.ts";

export default chat(
    "qwen3.8-flash",
    "Qwen3.8-Flash",
    "Analyze text, images and videos with Qwen3.8-Flash.",
    131072,
    [0.0825, 0.0088, 0.2585],
);
