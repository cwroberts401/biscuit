export class FileTracer {
  readonly accessed = new Set<string>();
  readonly modified = new Set<string>();
  readonly discovered = new Set<string>();

  trackRead(path: string): void {
    this.accessed.add(path);
  }

  trackWrite(path: string): void {
    this.modified.add(path);
    this.accessed.add(path);
  }

  trackDiscovered(paths: string[]): void {
    for (const p of paths) {
      this.discovered.add(p);
    }
  }

  summary(): string {
    const parts: string[] = [];
    if (this.accessed.size > 0) {
      parts.push(`Read: ${[...this.accessed].join(", ")}`);
    }
    if (this.modified.size > 0) {
      parts.push(`Modified: ${[...this.modified].join(", ")}`);
    }
    return parts.join("\n");
  }
}
