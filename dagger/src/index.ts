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
    let ctr = dag
      .container()
      .from("node:22-slim")
      .withExec(["apt-get", "update", "-qq"])
      .withExec(["apt-get", "install", "-y", "-qq", "git", "ripgrep"])
      .withDirectory("/app", source, { exclude: ["node_modules", "dist"] })
      .withWorkdir("/app")
      .withExec(["npm", "ci"])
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

  /**
   * Run the biscuit test suite inside a container.
   */
  @func()
  async test(source: Directory): Promise<string> {
    return dag
      .container()
      .from("node:22-slim")
      .withDirectory("/app", source, { exclude: ["node_modules", "dist"] })
      .withWorkdir("/app")
      .withExec(["npm", "ci"])
      .withExec(["npm", "test"])
      .stdout();
  }
}
