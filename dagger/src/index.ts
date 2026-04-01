import {
  dag,
  Container,
  Directory,
  Secret,
  object,
  func,
} from "@dagger.io/dagger";

@object()
class Biscuit {
  /**
   * Base container with node, git, ripgrep, and deps installed.
   */
  private base(source: Directory): Container {
    return dag
      .container()
      .from("node:22-slim")
      .withExec(["apt-get", "update", "-qq"])
      .withExec(["apt-get", "install", "-y", "-qq", "git", "ripgrep"])
      .withDirectory("/app", source, { exclude: ["node_modules", "dist"] })
      .withWorkdir("/app")
      .withExec(["npm", "ci"]);
  }

  /**
   * Type-check the project with tsc --noEmit.
   */
  @func()
  async lint(source: Directory): Promise<string> {
    return this.base(source)
      .withExec(["npx", "tsc", "--noEmit"])
      .stdout();
  }

  /**
   * Compile TypeScript to dist/.
   */
  @func()
  async build(source: Directory): Promise<Directory> {
    return this.base(source)
      .withExec(["npx", "tsc"])
      .directory("/app/dist");
  }

  /**
   * Run the test suite.
   */
  @func()
  async test(source: Directory): Promise<string> {
    return this.base(source)
      .withExec(["npx", "tsx", "--test", "test/**/*.test.ts"])
      .stdout();
  }

  /**
   * Run the full CI pipeline: lint, build, test. Fails fast on any step.
   */
  @func()
  async ci(source: Directory): Promise<string> {
    const ctr = this.base(source)
      .withExec(["npx", "tsc", "--noEmit"])
      .withExec(["npx", "tsc"])
      .withExec(["npx", "tsx", "--test", "test/**/*.test.ts"]);

    return ctr.stdout();
  }

  /**
   * Run biscuit against a source directory with a given task.
   * Returns the modified source directory.
   */
  @func()
  async run(
    source: Directory,
    task: string,
    provider: string = "anthropic",
    model: string = "",
    taskName: string = "default",
    apiKey?: Secret,
  ): Promise<Directory> {
    let ctr = this.base(source)
      .withExec(["npx", "tsc"]);

    if (apiKey) {
      const envVar = provider === "openai" ? "OPENAI_API_KEY" : "ANTHROPIC_API_KEY";
      ctr = ctr.withSecretVariable(envVar, apiKey);
    }

    ctr = ctr
      .withEnvVariable("BISCUIT_PROVIDER", provider)
      .withEnvVariable("BISCUIT_MODEL", model)
      .withWorkdir("/work")
      .withDirectory("/work", source)
      .withExec([
        "node",
        "/app/dist/index.js",
        "--task",
        task,
        "--task-name",
        taskName,
      ]);

    return ctr.directory("/work");
  }
}
