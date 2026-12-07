import { expect, test } from "vite-plus/test";
import { createDaemonDescriptor } from "../src/index.ts";

test("createDaemonDescriptor validates config and sets defaults", () => {
  const handle = createDaemonDescriptor({
    vaultPath: "/Users/jsonlee/Documents/ObsidianVault",
    projectsRoot: "Projects",
    socketPath: "/tmp/bot-dashboard.sock",
    warmAcpIdleTtlMs: 1_800_000,
    webhooks: [],
  });

  expect(handle.status).toBe("initialized");
  expect(handle.config.projectsRoot).toBe("Projects");
  expect(handle.config.warmAcpIdleTtlMs).toBe(1_800_000);
});
