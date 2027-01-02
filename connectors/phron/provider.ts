import { z } from "zod";
import { defineProvider, presets } from "@shared/core";

/**
 * Phron Sandboxes (https://phron.net/docs/sandboxes/). Every call is a unary
 * Connect request: POST /zonhoren.phron.v1.SandboxService/<Method> with a
 * JSON body. The credential is an API client (client ID + secret) traded for
 * a short-lived token (`auth.oauth2`). One API client serves every Monid
 * workspace, so each Sandbox is a `phron/sandbox` resource and the ownership
 * gate keeps a workspace to its own.
 */
export default defineProvider({
    name: "phron",
    meta: {
        displayName: "Phron",
        summary:
            "Cloud sandboxes for agents that pause with memory, processes and files kept.",
        description:
            "Phron Sandboxes come in three types: the Standard Sandbox, an " +
            "isolated environment for running code; the Standard Devbox, a " +
            "full Linux machine with its own kernel, Docker, systemd and a " +
            "desktop; and the Performance Devbox, the same on faster " +
            "processors. Create one from a template, run shell commands, " +
            "read and write files, then pause it: memory, running processes and files are " +
            "normally kept, and resuming picks up where it left off. Billed " +
            "by the second while running, and for the kept state while paused.",
        homepageUrl: "https://phron.net",
        docsUrl: "https://phron.net/docs/sandboxes/",
        categories: ["virtual-machines"],
        notes: [
            "Sandboxes are OWNED RESOURCES: endpoints that take a sandboxId " +
            "only act on Sandboxes this workspace created — a foreign or " +
            "unknown id is a uniform 404.",
            "A Sandbox is deleted when its lifetime ends (lifetimeSeconds at " +
            "create, at most 28 days), paused or not.",
        ],
    },
    auth: {
        inject: presets.auth.bearer(),
        credentials: z.object({
            clientId: z.string().min(1),
            clientSecret: z.string().min(1),
        }),
        oauth2: { tokenUrl: "https://api.phron.net/oauth/token" },
    },
    request: { baseUrl: "https://api.phron.net" },
    timeouts: { requestMs: 60_000, runMs: 120_000 },
});
