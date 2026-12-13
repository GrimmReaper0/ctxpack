<div align="center">

![ctxpack — Zero-dependency codebase context packer, AST skeletonizer, and secret redactor](assets/social-preview.png)

# ctxpack

**Zero-dependency codebase-to-prompt CLI, AST-style signature skeletonizer, and secret redactor for LLMs.**

[![CI](https://github.com/GrimmReaper0/ctxpack/actions/workflows/ci.yml/badge.svg)](https://github.com/GrimmReaper0/ctxpack/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-0-16a34a.svg)](#quick-start)
[![Node.js >= 18](https://img.shields.io/badge/Node.js-%3E%3D18.0.0-339933.svg)](package.json)

</div>

---

**`ctxpack`** converts any local repository or directory into a clean, token-budgeted **XML**, **Markdown**, or **JSON** prompt bundle in milliseconds—built for **context engineering** workflows with **Claude**, **Claude Code**, **Cursor**, **ChatGPT**, **Gemini**, and **DeepSeek**.

Unlike heavy multi-package repository packers, `ctxpack` ships as a **single zero-dependency Node.js CLI** that runs **100% locally** with zero API keys, zero cloud uploads, and built-in **secret redaction** before code ever leaves your machine.

## Preview

![ctxpack CLI output showing signature skeletonization and automatic secret redaction](assets/cli-preview.png)

## Why ctxpack?

Feeding raw repositories into an LLM context window wastes 70–95% of your token budget on function bodies, comments, and lockfiles—causing context distraction and higher API costs—while risking accidental leaks of `.env` keys or database URIs.

- **Up to 94%+ Token Reduction (`--mode skeleton`)**: Preserves imports, exports, interfaces, types, classes, and function signatures while collapsing implementation bodies.
- **Automatic Secret Redaction (Enabled by Default)**: Automatically scrubs API keys, GitHub PATs, private keys, JWTs, and database connection strings before stdout or file output.
- **Zero Dependencies, Instant Execution**: Built strictly on Node.js built-ins (`node:fs`, `node:path`). No `node_modules` bloat, no native binary builds, no telemetry.
- **LLM-Ready Output Formats**: Export structured **XML** (ideal for Claude and Gemini), **Markdown**, or **JSON** with per-file token estimates.
- **Smart Noise Filtering**: Automatically skips `node_modules`, `.git`, `dist`, `build`, `.next`, lockfiles, binaries, and oversized files (`--max-kb`).

## Quick Start

```bash
# Run directly on the current directory (defaults: skeleton mode + XML + secret redaction)
npx ctxpack . -o context.xml

# Pack a local folder with comments stripped as Markdown
npx ctxpack ./src --mode strip-comments --format markdown -o context.md

# Generate an ultra-compact file map as JSON
npx ctxpack . --mode map --format json -o map.json

# Pipe packed context straight to clipboard (macOS / Windows PowerShell)
npx ctxpack . --mode skeleton | pbcopy
npx ctxpack . --mode skeleton | Set-Clipboard
```

## Compression Modes & Measured Token Savings

Measured directly on `ctxpack`'s own CLI source (`./cli/ctxpack.mjs`, 231 lines / 4,920 raw tokens):

| Mode | Output Tokens | Reduction | What It Keeps | Best Use Case |
| :--- | ---: | ---: | :--- | :--- |
| `full` | 4,920 | 0.0% | Entire file contents (secrets still redacted) | Deep single-module debugging |
| `strip-comments` | 4,798 | -2.5% | Code without `//` or `/* */` comments | Clean refactors & code reviews |
| `skeleton` *(default)* | 259 | **-94.7%** | Imports, types, interfaces, classes & signatures | Architecture mapping, PR reviews, agent onboarding |
| `map` | 13 | **-99.7%** | File paths and line counts only | Repo orientation & token budgeting |

## Built-In Secret Redaction Rules

Secret scanning runs automatically on every file unless `--no-redact` is explicitly passed. Matches are replaced in-place with `[REDACTED:<RULE_ID>]`:

| Rule ID | Detects |
| :--- | :--- |
| `PRIVATE_KEY` | RSA, EC, DSA, and OpenSSH PEM private key blocks |
| `AWS_ACCESS_KEY` | AWS `AKIA` / `ASIA` access key IDs |
| `OPENAI_API_KEY` | OpenAI `sk-` and `sk-proj-` API keys |
| `ANTHROPIC_API_KEY` | Anthropic `sk-ant-` and `sk-ant-api03-` keys |
| `GOOGLE_API_KEY` | Google `AIza...` API keys |
| `GITHUB_TOKEN` | Classic (`ghp_`) and fine-grained (`github_pat_`) tokens |
| `STRIPE_SECRET` | Live Stripe secret, restricted, and webhook keys |
| `DATABASE_URI` | `postgres://`, `postgresql://`, `mysql://`, `mongodb(+srv)://`, and `redis://` URIs with credentials |
| `JWT_TOKEN` | Three-part base64url JSON Web Tokens (`eyJ...`) |

## Comparison

| Feature | ctxpack | Manual Copy/Paste | Heavy CLI Packers |
| :--- | :---: | :---: | :---: |
| Zero-dependency single-file CLI | **Yes** | — | No |
| Signature skeletonizer (`--mode skeleton`) | **Yes** | No | Varies |
| Built-in secret redaction (9 rules) | **Yes** | No | Partial / Plugin |
| XML, Markdown & JSON exports | **Yes** | No | Yes |
| 100% local & offline | **Yes** | Yes | Usually |

## CLI Reference

```text
Usage: ctxpack [dir] [options]

Options:
  -m, --mode <mode>      full | strip-comments | skeleton | map (default: skeleton)
  -f, --format <fmt>     xml | markdown | json (default: xml)
  -o, --output <file>    Write packed output to file instead of stdout
      --no-redact        Disable automatic credential redaction
      --max-kb <n>       Skip files larger than N KB (default: 250)
  -h, --help             Show help
```

## Local Development

```bash
git clone https://github.com/GrimmReaper0/ctxpack.git
cd ctxpack
node ./cli/ctxpack.mjs --help
npm test
```

## Security & Privacy

`ctxpack` executes strictly in your local Node.js runtime. No source code is transmitted to external servers. See [SECURITY.md](SECURITY.md) to report detection gaps or vulnerabilities.

## Contributing

Contributions are welcome — especially new language skeletonizers (Ruby, PHP, Kotlin, Swift, Go, Rust) and secret detection rules. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a PR.

## License

MIT © 2026 grimmerofhope
