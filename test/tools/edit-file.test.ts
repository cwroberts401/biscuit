import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { writeFile, readFile, mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { editFileTool } from "../../src/tools/edit-file.js";

describe("edit_file tool", () => {
  it("replaces a unique string", async () => {
    const dir = await mkdtemp(join(tmpdir(), "biscuit-test-"));
    const filePath = join(dir, "test.txt");
    await writeFile(filePath, "hello world");

    const result = await editFileTool.execute({
      path: filePath,
      old_string: "hello",
      new_string: "goodbye",
    });

    assert.ok(result.output.includes("Edited"));
    const content = await readFile(filePath, "utf-8");
    assert.equal(content, "goodbye world");

    await rm(dir, { recursive: true });
  });

  it("creates a new file with empty old_string", async () => {
    const dir = await mkdtemp(join(tmpdir(), "biscuit-test-"));
    const filePath = join(dir, "new.txt");

    const result = await editFileTool.execute({
      path: filePath,
      old_string: "",
      new_string: "brand new file",
    });

    assert.ok(result.output.includes("Created"));
    const content = await readFile(filePath, "utf-8");
    assert.equal(content, "brand new file");

    await rm(dir, { recursive: true });
  });

  it("errors when old_string not found", async () => {
    const dir = await mkdtemp(join(tmpdir(), "biscuit-test-"));
    const filePath = join(dir, "test.txt");
    await writeFile(filePath, "hello world");

    const result = await editFileTool.execute({
      path: filePath,
      old_string: "xyz",
      new_string: "abc",
    });

    assert.ok(result.error?.includes("not found"));

    await rm(dir, { recursive: true });
  });

  it("errors when old_string matches multiple times", async () => {
    const dir = await mkdtemp(join(tmpdir(), "biscuit-test-"));
    const filePath = join(dir, "test.txt");
    await writeFile(filePath, "aaa bbb aaa");

    const result = await editFileTool.execute({
      path: filePath,
      old_string: "aaa",
      new_string: "ccc",
    });

    assert.ok(result.error?.includes("2 times"));

    await rm(dir, { recursive: true });
  });
});
