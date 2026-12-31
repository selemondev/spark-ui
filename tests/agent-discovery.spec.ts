import { readFileSync, readdirSync } from "node:fs";
import { afterEach, expect, it, vi } from "vite-plus/test";
import config from "../docs/.vitepress/config.mjs";
import { initWebMCP, type WebMCPTool } from "../docs/.vitepress/theme/webmcp";

const nav = config.themeConfig!.nav!;

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function loadTools(navigate = vi.fn(async (_url: string) => true)) {
  const tools: WebMCPTool[] = [];
  const provideContext = vi.fn();
  const registerTool = vi.fn((tool: WebMCPTool) => {
    tools.push(tool);
  });
  vi.stubGlobal("window", {});
  vi.stubGlobal("document", { modelContext: { registerTool } });
  vi.stubGlobal("navigator", { modelContext: { provideContext } });

  await initWebMCP(nav, navigate);

  expect(provideContext).not.toHaveBeenCalled();
  expect(tools).toHaveLength(4);
  return (name: string, params: Record<string, unknown>) =>
    tools.find((tool) => tool.name === name)!.execute(params);
}

it("lists every documented component and resolves each label to its actual page", async () => {
  const execute = await loadTools();
  const { results, count } = await execute("searchComponents", { query: "" });
  const pages = readdirSync("docs/content/components")
    .filter((file) => file.endsWith(".md"))
    .map((file) => `/content/components/${file.replace(/\.md$/, ".html")}`);

  expect(count).toBe(pages.length);
  const details = await Promise.all(
    (results as string[]).map((componentName) => execute("getComponentDetails", { componentName })),
  );
  expect(new Set(details.map(({ documentationUrl }) => documentationUrl))).toEqual(new Set(pages));
  expect(await execute("searchComponents", { query: " AnDroId " })).toMatchObject({
    count: 1,
    results: ["Android"],
  });
  expect(await execute("getComponentDetails", { componentName: "Aurora Text" })).toMatchObject({
    documentationUrl: "/content/components/aurora.html",
  });
  expect(await execute("searchComponents", { query: "avatar-circles" })).toMatchObject({
    results: ["Avatar Circle"],
  });
  expect(await execute("searchComponents", {})).toHaveProperty("error");
});

it("only navigates to known pages and reports unsuccessful navigation", async () => {
  const navigate = vi.fn(async (_url: string) => true);
  const execute = await loadTools(navigate);
  for (const componentName of ["../guide", "Unknown", "", undefined]) {
    expect(await execute("getComponentDetails", { componentName })).toHaveProperty("error");
    expect(await execute("navigateToComponent", { componentName })).toHaveProperty("error");
  }
  expect(navigate).not.toHaveBeenCalled();
  expect(await execute("navigateToComponent", { componentName: "avatar-circles" })).toMatchObject({
    componentName: "Avatar Circle",
    navigatedTo: "/content/components/avatar-circles.html",
  });
  expect(navigate).toHaveBeenCalledWith("/content/components/avatar-circles.html");
  navigate.mockResolvedValueOnce(false);
  expect(await execute("navigateToComponent", { componentName: "Aurora Text" })).toHaveProperty(
    "error",
  );
});

it("aborts previous registrations and rolls back the batch when a tool fails", async () => {
  const signals: AbortSignal[] = [];
  const failure = new Error("Registration failed");
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const registerTool = vi.fn(async (tool: WebMCPTool, options: { signal: AbortSignal }) => {
    signals.push(options.signal);
    await Promise.resolve();
    options.signal.throwIfAborted();
    if (tool.name === "getComponentDetails") throw failure;
  });
  vi.stubGlobal("window", {});
  vi.stubGlobal("document", { modelContext: { registerTool } });
  vi.stubGlobal("navigator", {});
  const first = initWebMCP(nav, vi.fn());
  const second = initWebMCP(nav, vi.fn());
  await Promise.all([first, second]);
  expect(signals).toHaveLength(8);
  expect(new Set(signals).size).toBe(2);
  expect(signals.every((signal) => signal.aborted)).toBe(true);
  expect(error).toHaveBeenCalledExactlyOnceWith("Failed to register WebMCP tools:", failure);
});

it("stays silent when the browser has no usable WebMCP API", async () => {
  const warn = vi.spyOn(console, "warn");
  const error = vi.spyOn(console, "error");
  vi.stubGlobal("window", {});
  vi.stubGlobal("document", { modelContext: {} });
  vi.stubGlobal("navigator", {});
  await initWebMCP(nav, vi.fn());
  expect(warn).not.toHaveBeenCalled();
  expect(error).not.toHaveBeenCalled();
});

it("explains how to copy component files through the legacy API without a package install command", async () => {
  const provideContext = vi.fn();
  vi.stubGlobal("window", {});
  vi.stubGlobal("document", { modelContext: {} });
  vi.stubGlobal("navigator", { modelContext: { provideContext } });

  await initWebMCP(nav, vi.fn());

  const { tools } = provideContext.mock.calls[0]![0];
  const setup = tools.find((tool: WebMCPTool) => tool.name === "getInstallationInstructions");
  const instructions = await setup.execute({});
  expect(instructions.message).toMatch(/copy.*files/i);
  expect(instructions.documentationUrl).toBe("/content/guide/getting-started/installation.html");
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
