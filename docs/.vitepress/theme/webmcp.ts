import type { DefaultTheme } from "vitepress";
import { version } from "../../package.json";

interface ModelContext {
  registerTool?: (tool: WebMCPTool, options?: { signal?: AbortSignal }) => Promise<void> | void;
  provideContext?: (context: {
    tools: WebMCPTool[];
    metadata: { name: string; description: string; version: string };
  }) => void;
}

declare global {
  interface Document {
    modelContext?: ModelContext;
  }
  interface Navigator {
    modelContext?: ModelContext;
  }
}

export interface WebMCPTool {
  name: string;
  description: string;
  inputSchema: {
    type: "object";
    properties: Record<string, { type: "string"; description: string }>;
    required?: string[];
  };
  execute: (params: Record<string, unknown>) => Promise<Record<string, unknown>>;
}

let registration: AbortController | undefined;

function normalize(value: string) {
  return value.toLowerCase().replace(/[\s_-]+/g, "");
}

// Labels and filenames can differ, e.g. "Aurora Text" links to aurora.md.
function componentPages(nav: DefaultTheme.NavItem[]) {
  return nav
    .flatMap((group) => ("items" in group ? (group.items ?? []) : []))
    .flatMap((item) => {
      if (!("link" in item)) return [];
      const match = /^\/content\/components\/([\w-]+)\.(?:md|html)$/.exec(item.link);
      if (!match) return [];
      return [
        {
          name: item.text,
          url: item.link.replace(/\.md$/, ".html"),
          keys: [normalize(item.text), normalize(match[1]!)],
        },
      ];
    });
}

export async function initWebMCP(
  nav: DefaultTheme.NavItem[],
  navigate: (url: string) => Promise<boolean>,
) {
  if (typeof window === "undefined") return;
  const modelContext = [document.modelContext, navigator.modelContext].find(
    (context) =>
      typeof context?.registerTool === "function" || typeof context?.provideContext === "function",
  );
  if (!modelContext) return;

  const pages = componentPages(nav);
  function findPage(name: unknown) {
    if (typeof name !== "string") return;
    const key = normalize(name);
    return pages.find((page) => page.keys.includes(key));
  }

  const componentInput: WebMCPTool["inputSchema"] = {
    type: "object",
    properties: {
      componentName: { type: "string", description: "Component name or documentation slug" },
    },
    required: ["componentName"],
  };

  const tools: WebMCPTool[] = [
    {
      name: "searchComponents",
      description: "Search Spark UI components by name or documentation slug",
      inputSchema: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Search text, or an empty string to list all components",
          },
        },
        required: ["query"],
      },
      execute: async ({ query }) => {
        if (typeof query !== "string") return { error: "Provide a search string." };
        const key = normalize(query);
        const results = pages
          .filter((page) => page.keys.some((value) => value.includes(key)))
          .map((page) => page.name);
        return {
          results,
          count: results.length,
          message: `Found ${results.length} components matching "${query}"`,
        };
      },
    },
    {
      name: "getComponentDetails",
      description: "Get the documentation link for a Spark UI component",
      inputSchema: componentInput,
      execute: async ({ componentName }) => {
        const page = findPage(componentName);
        if (!page) return { error: "Component not found. Use searchComponents to find a name." };
        return {
          componentName: page.name,
          documentationUrl: page.url,
          message: `Component documentation available at ${page.url}`,
        };
      },
    },
    {
      name: "getInstallationInstructions",
      description: "Learn how to copy Spark UI components into a Vue or Nuxt project",
      inputSchema: { type: "object", properties: {} },
      execute: async () => ({
        documentationUrl: "/content/guide/getting-started/installation.html",
        message:
          "Follow the setup guide for shared dependencies. Copy the files from the component page's Installation section into your project, then add any dependencies and styles listed there.",
      }),
    },
    {
      name: "navigateToComponent",
      description: "Navigate to a component documentation page",
      inputSchema: componentInput,
      execute: async ({ componentName }) => {
        const page = findPage(componentName);
        if (!page) return { error: "Component not found. Use searchComponents to find a name." };
        if (!(await navigate(page.url)))
          return { error: `Could not open ${page.name} documentation.` };
        return {
          componentName: page.name,
          navigatedTo: page.url,
          message: `Navigated to ${page.name} documentation`,
        };
      },
    },
  ];

  // A second registration with the same name fails until the previous tool is removed.
  registration?.abort();
  const controller = new AbortController();
  registration = controller;
  try {
    if (modelContext.registerTool) {
      const register = modelContext.registerTool.bind(modelContext);
      await Promise.all(tools.map(async (tool) => register(tool, { signal: controller.signal })));
    } else {
      modelContext.provideContext?.({
        tools,
        metadata: {
          name: "Spark UI Documentation",
          description: "Animated components library for Vue.js",
          version,
        },
      });
    }
  } catch (error) {
    if (controller.signal.aborted) return;
    controller.abort();
    console.error("Failed to register WebMCP tools:", error);
  }
}
