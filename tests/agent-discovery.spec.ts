import { readFileSync } from "node:fs";
import { afterEach, expect, it, vi } from "vite-plus/test";
import { initWebMCP } from "../docs/.vitepress/theme/webmcp";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("explains how to copy component files without a package install command", async () => {
  const provideContext = vi.fn();
  vi.stubGlobal("window", {});
  vi.stubGlobal("document", {});
  vi.stubGlobal("navigator", { modelContext: { provideContext } });
  vi.spyOn(console, "warn").mockImplementation(() => {});

  initWebMCP();

  const { tools } = provideContext.mock.calls[0]![0];
  const setup = tools.find((tool: { name: string }) => tool.name === "getInstallationInstructions");
  const instructions = await setup.execute({});
  expect(instructions.message).toMatch(/copy.*files/i);
  expect(instructions).not.toHaveProperty("command");
  expect(instructions).not.toHaveProperty("packageManager");
});

it("publishes project setup documentation without advertising an npm package", () => {
  const catalog = readFileSync("docs/public/.well-known/api-catalog", "utf8");
  const { linkset } = JSON.parse(catalog);
  expect(linkset[0]["service-doc"]).toContainEqual(
    expect.objectContaining({
      href: "https://ui.selemon.dev/content/guide/getting-started/installation.html",
    }),
  );
  expect(catalog).not.toContain("npmjs.com/package/");
});
