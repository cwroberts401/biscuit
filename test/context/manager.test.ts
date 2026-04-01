import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { ContextManager } from "../../src/context/manager.js";
import type { ManifestConfig } from "../../src/context/manifest.js";

describe("ContextManager", () => {
  it("builds system prompt with base only when no manifest", () => {
    const ctx = new ContextManager(null, "default");
    const prompt = ctx.buildSystemPrompt("Base prompt.");

    assert.ok(prompt.startsWith("Base prompt."));
    assert.ok(prompt.includes("Navigation Tips"));
  });

  it("includes task instructions from manifest", () => {
    const manifest: ManifestConfig = {
      tasks: {
        "fix-bug": {
          include: ["src/**/*.ts"],
          instructions: "Focus on error handling.",
        },
      },
    };

    const ctx = new ContextManager(manifest, "fix-bug");
    const prompt = ctx.buildSystemPrompt("Base.");

    assert.ok(prompt.includes("Focus on error handling."));
  });

  it("falls back to default task", () => {
    const manifest: ManifestConfig = {
      tasks: {
        default: {
          include: ["src/**/*.ts"],
          instructions: "Default instructions.",
        },
      },
    };

    const ctx = new ContextManager(manifest, "unknown-task");
    const prompt = ctx.buildSystemPrompt("Base.");

    assert.ok(prompt.includes("Default instructions."));
  });

  it("includes tracer summary after tracking files", () => {
    const ctx = new ContextManager(null, "default");
    ctx.tracer.trackRead("src/foo.ts");
    ctx.tracer.trackWrite("src/bar.ts");

    const prompt = ctx.buildSystemPrompt("Base.");

    assert.ok(prompt.includes("src/foo.ts"));
    assert.ok(prompt.includes("src/bar.ts"));
    assert.ok(prompt.includes("Modified"));
  });
});
