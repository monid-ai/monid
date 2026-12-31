import { z } from "zod";

/** `POST /v1/boxes`, without what belongs to the account (snapshots). */
export const zCreateBoxBody = z.strictObject({
    name: z.string().max(200).describe("A name to recognise the box by.")
        .optional(),
    image: z.string().max(200).describe(
        "What the box starts from, from List Images, such as `browser`. " +
            "Without it: `base`.",
    ).optional(),
    packages: z.strictObject({
        npm: z.array(z.string().max(200)).max(20).optional(),
        pip: z.array(z.string().max(200)).max(20).optional(),
    }).describe(
        "Packages to install once the box runs. The box is returned at once; " +
            "Get Box says in `packages.status` when they are ready.",
    ).optional(),
    resources: z.strictObject({
        cpu: z.number().min(0.25).max(4).describe("vCPUs. Without it: 1.")
            .optional(),
        memory_mb: z.number().int().min(256).max(8192).describe(
            "Memory in MB. Without it: 1024.",
        ).optional(),
        disk_mb: z.number().int().min(512).max(102400).describe(
            "Disk in MB. Without it: 1024.",
        ).optional(),
    }).describe("The size of the box. Bigger boxes cost more a second.")
        .optional(),
    sleep_after_seconds: z.number().int().min(60).max(86400).describe(
        "Put the box to sleep after this many seconds without use. Its files " +
            "are kept, and usually its programs: the next command wakes it " +
            "and they go on. A program that only waits does not count as use.",
    ).optional(),
    start_command: z.string().max(4096).describe(
        "A command the box runs each time it starts, such as `npm start`, and " +
            "again after a crash.",
    ).optional(),
    private_previews: z.boolean().describe(
        "Only visitors with the box's `preview_key` can open its links.",
    ).optional(),
    network: z.strictObject({
        mode: z.enum(["open", "list", "none"]),
        allow: z.array(z.string().max(300)).max(100).optional(),
    }).describe(
        "Which sites the box can connect to. `list` allows only those in " +
            "`allow`; add `packages` there for npm, pip and apt.",
    ).optional(),
});
