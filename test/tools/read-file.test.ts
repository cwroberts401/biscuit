import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { writeFile, mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { readFileTool } from "../../src/tools/read-file.js";

describe("read_file tool", () => {
  it("reads an existing file", async () => {
    const dir = await mkdtemp(join(tmpdir(), "biscuit-test-"));
    const filePath = join(dir, "test.txt");
    await writeFile(filePath, "hello world");

    const result = await readFileTool.execute({ path: filePath });
    assert.equal(result.output, "hello world");
    assert.equal(result.error, undefined);

    await rm(dir, { recursive: true });
  });

  it("returns error for missing file", async () => {
    const result = await readFileTool.execute({ path: "/tmp/nonexistent-biscuit-file" });
    assert.equal(result.output, "");
    assert.ok(result.error?.includes("Failed to read"));
  });
});
