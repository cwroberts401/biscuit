# biscuit

A tiny autonomous coding bot. Minimal dependencies, runs locally or in CI/CD via Dagger.

## Quick Start

```bash
# Install
mise install        # sets up node 22 + dagger
npm install

# Run locally
npx tsx src/index.ts --task "Fix the failing test" --verbose

# Run via Dagger
dagger call run --source=. --task="Add input validation to the API"
```

## Provider Support

Set via `--provider` flag or `BISCUIT_PROVIDER` env var:

- **anthropic** (default) — requires `ANTHROPIC_API_KEY`
- **openai** — requires `OPENAI_API_KEY`

Model override: `--model claude-sonnet-4-20250514` or `BISCUIT_MODEL` env var.

## Context Management

Create a `biscuit.config.ts` in your repo to control which files the bot sees:

```typescript
export default {
  tasks: {
    default: {
      include: ["src/**/*.ts"],
      exclude: ["**/*.test.ts"],
    },
    "fix-bug": {
      include: ["src/**/*.ts", "test/**/*.ts"],
      instructions: "Check test files for expected behavior.",
    },
  },
};
```

The bot also has search, directory tree, and directory summary tools to discover files on-demand.

## Tools

The bot has access to:

| Tool | Description |
|------|-------------|
| `read_file` | Read file contents |
| `edit_file` | Replace exact strings in files or create new files |
| `run_command` | Execute shell commands (tests, linters, builds) |
| `search` | Grep/ripgrep pattern search |
| `git` | Branch, commit, diff, status, log |
| `directory_tree` | List directory tree with depth control |
| `directory_summary` | Heuristic summaries of files in a directory |

## CI/CD

### GitHub Actions

```yaml
- name: Run biscuit
  run: |
    dagger call run \
      --source=. \
      --task="${{ github.event.issue.body }}" \
      --provider=anthropic
  env:
    ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
```

## Testing

```bash
npx tsx --test test/**/*.test.ts
```

## Architecture

```
src/
  index.ts          — CLI entry point (node:util/parseArgs)
  agent.ts          — Core tool-use loop
  config.ts         — Load biscuit.config.ts + env vars
  providers/        — LLM provider adapters (Anthropic, OpenAI)
  tools/            — Tool implementations (read, edit, search, git, etc.)
  context/          — Context management (manifest, file tracer, prompt builder)
dagger/src/         — Dagger module for containerized execution
```

3 runtime dependencies: `@anthropic-ai/sdk`, `openai`, `fast-glob`.
