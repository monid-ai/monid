import { z } from "zod";

export const zBody = z.object({
    packages: z.array(
        z.object({
            ecosystem: z.enum([
                "npm",
                "pypi",
                "go",
                "crates.io",
                "maven",
                "rubygems",
                "nuget",
                "packagist",
            ]),
            name: z.string(),
            version: z.string(),
        }).strict(),
    ).min(1).max(300).optional(),
    manifest: z.string().min(2).max(500000).optional(),
    limit: z.number().int().min(1).max(10).optional(),
}).strict();
