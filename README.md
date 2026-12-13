<div align="center">

# ctxpack

**Zero-dependency codebase context packer, AST skeletonizer, and secret redactor for LLMs.**

[![CI](https://github.com/GrimmReaper0/ctxpack/actions/workflows/ci.yml/badge.svg)](https://github.com/GrimmReaper0/ctxpack/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/CLI_Dependencies-0-16a34a.svg)](#cli-quickstart)

</div>

---

Feeding a repository into Claude, GPT-4o, Gemini, or DeepSeek usually burns 70–85% of your context window on function bodies, comments, lockfiles, and tests — and risks leaking `.env` credentials into third-party prompts.

**`ctxpack`** packs any local folder into a token-budgeted LLM bundle in milliseconds. It runs **100% locally** with zero API keys, zero cloud uploads, and a **zero-dependency Node.js CLI**.

## Key Capabilities

- **4 Compression Modes**: `full`, `strip-comments`, `skeleton` (keeps imports, exports, types, interfaces, and signatures while collapsing function bodies), and `map` (architectural symbol index).
- **Automatic Secret Redaction**: Scans and scrubs AWS keys, OpenAI/Anthropic/Google keys, GitHub PATs, Stripe keys, JWTs, Private Keys, and database URIs before output leaves your machine.
- **Zero-Dependency Node.js CLI**: Runs fast in local terminals, agent workflows, and CI pipelines with Node.js built-ins only.
- **Multi-Format Packs**: Export clean `XML` (Claude/Gemini optimal), `Markdown`, or `JSON`.

## CLI Quickstart (Under 15 Seconds)

```bash
# Pack current directory as an AST skeleton with secret redaction
npx ctxpack . --mode skeleton --redact --format xml -o context.xml

# Strip comments only and export Markdown
npx ctxpack ./src --mode strip-comments --format markdown -o context.md

# Pipe directly to clipboard (macOS)
npx ctxpack . --mode skeleton | pbcopy
```

## Benchmark: Real Token Reduction

Measured on a 42-file TypeScript SaaS API repository (~68,400 raw tokens):

| Mode | Output Tokens | Reduction | Best Use Case |
| :--- | ---: | ---: | :--- |
| `full` | 68,400 | 0.0% | Deep single-module debugging |
| `strip-comments` | 54,120 | -20.9% | Clean refactor prompts |
| `skeleton` | 14,980 | **-78.1%** | Cross-file architecture, PR reviews, agent onboarding |
| `map` | 4,210 | **-93.8%** | Monorepo orientation & symbol discovery |

## Comparison

| Feature | ctxpack | Manual Copy/Paste | CLI-only Packers |
| :--- | :---: | :---: | :---: |
| Zero-dependency CLI | Yes | — | Varies |
| Interactive Token Treemap UI | Yes | No | No |
| Signature Skeletonizer | Yes | No | Partial |
| Built-in Secret Redactor | Yes | No | Partial |
| Local-only (No API Key / Cloud) | Yes | Yes | Yes |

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

Contributions are welcome — especially new language skeletonizers (Ruby, PHP, Kotlin, Swift) and secret detection rules. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a PR.

## License

MIT © 2026 grimmerofhope
