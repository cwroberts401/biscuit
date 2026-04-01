import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { writeFile, mkdir, mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { searchTool } from "../../src/tools/search.js";

describe("search tool", () => {
  it("finds pattern in files", async () => {
    const dir = await mkdtemp(join(tmpdir(), "biscuit-test-"));
    await writeFile(join(dir, "a.ts"), "const foo = 42;\nconst bar = 99;");
    await writeFile(join(dir, "b.ts"), "const baz = 1;");

    const result = await searchTool.execute({ pattern: "foo", path: dir });
    assert.ok(result.output.includes("foo"));
    assert.ok(!result.error);

    await rm(dir, { recursive: true });
  });

  it("returns no matches message", async () => {
    const dir = await mkdtemp(join(tmpdir(), "biscuit-test-"));
    await writeFile(join(dir, "a.ts"), "nothing here");

    const result = await searchTool.execute({ pattern: "zzzzzznotfound", path: dir });
    assert.equal(result.output, "No matches found");

    await rm(dir, { recursive: true });
  });
});
