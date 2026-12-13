# Contributing to ctxpack

Thank you for helping make `ctxpack` faster, safer, and useful across more languages.

## High-Impact Contribution Areas

1. **Language Skeletonizers**: Extend `cli/ctxpack.mjs` with clean signature extraction for Go, Ruby, Java, PHP, C++, or Swift.
2. **Secret Detection Rules**: Add high-precision, low-false-positive credential patterns to `SECRET_RULES` in `cli/ctxpack.mjs`.
3. **Tokenizer Calibration**: Benchmark against official BPE tokenizers and tighten estimation accuracy.

## Pull Request Checklist

- Keep the CLI strictly **zero-dependency** (Node.js built-ins only).
- Run `npm run lint` and `npm test` before pushing.
- Include realistic before/after token benchmarks if modifying compression logic.
- Keep PRs focused on a single feature or bug fix.
