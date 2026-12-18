import { chat } from "../../schema/chat.ts";

export default chat(
    "qwen4-max",
    "Qwen4-Max",
    "Reason over long text, answer questions or write code with Qwen4-Max.",
    262144,
    [1.275, 0.06375, 3.825],
);
