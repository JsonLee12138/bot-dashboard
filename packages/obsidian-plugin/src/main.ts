import { Plugin } from "obsidian";
import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { BotDashboardApp } from "./App.tsx";

export default class BotDashboardPlugin extends Plugin {
  private roots: Set<Root> = new Set();

  override async onload(): Promise<void> {
    this.addCommand({
      id: "open-bot-dashboard",
      name: "Open Bot Dashboard",
      callback: () => {
        const container = document.createElement("div");
        const root = createRoot(container);
        root.render(createElement(BotDashboardApp, { vaultName: this.app.vault.getName() }));
        this.roots.add(root);
      },
    });
  }

  override onunload(): void {
    for (const root of this.roots) {
      root.unmount();
    }
    this.roots.clear();
  }
}
