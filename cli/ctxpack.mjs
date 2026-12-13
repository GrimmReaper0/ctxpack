#!/usr/bin/env node
/**
 * ctxpack — Zero-dependency codebase context packer, skeletonizer & secret redactor
 * Run: npx ctxpack . --mode skeleton --redact --format xml
 * License: MIT
 */
import fs from 'node:fs';
import path from 'node:path';

const SKIP_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', '.next', 'coverage',
  'target', '__pycache__', '.venv', 'venv', 'vendor', '.idea', '.vscode',
]);

const SKIP_EXTS = new Set([
  'png', 'jpg', 'jpeg', 'gif', 'webp', 'ico', 'pdf', 'zip', 'tar', 'gz',
  'woff', 'woff2', 'ttf', 'eot', 'mp4', 'mp3', 'wasm', 'exe', 'lock', 'db', 'sqlite',
]);

const SKIP_FILES = new Set([
  'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml', 'bun.lockb', 'cargo.lock', 'poetry.lock',
]);

const SECRET_RULES = [
  { id: 'PRIVATE_KEY', re: /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/g },
  { id: 'AWS_ACCESS_KEY', re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g },
  { id: 'OPENAI_API_KEY', re: /\bsk-(?:proj-)?[A-Za-z0-9_-]{24,}\b/g },
  { id: 'ANTHROPIC_API_KEY', re: /\bsk-ant-(?:api03-)?[A-Za-z0-9_-]{24,}\b/g },
  { id: 'GOOGLE_API_KEY', re: /\bAIza[0-9A-Za-z_-]{35}\b/g },
  { id: 'GITHUB_TOKEN', re: /\b(?:ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{36,})\b/g },
  { id: 'STRIPE_SECRET', re: /\b(?:sk_live_|rk_live_|whsec_)[A-Za-z0-9]{20,}\b/g },
  { id: 'DATABASE_URI', re: /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^:\s'"`]+:[^@\s'"`]+@[^\s'"`]+/gi },
  { id: 'JWT_TOKEN', re: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g },
];

function parseArgs(argv) {
  const opts = {
    dir: '.',
    mode: 'skeleton',
    format: 'xml',
    redact: true,
    output: '',
    maxKb: 250,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') opts.help = true;
    else if (arg === '--mode' || arg === '-m') opts.mode = argv[++i] || 'skeleton';
    else if (arg === '--format' || arg === '-f') opts.format = argv[++i] || 'xml';
    else if (arg === '--output' || arg === '-o') opts.output = argv[++i] || '';
    else if (arg === '--no-redact') opts.redact = false;
    else if (arg === '--redact') opts.redact = true;
    else if (arg === '--max-kb') opts.maxKb = Number(argv[++i] || 250);
    else if (!arg.startsWith('-')) opts.dir = arg;
  }
  return opts;
}

function estimateTokens(text) {
  if (!text) return 0;
  const lexemes = text.match(/[A-Za-z_][A-Za-z0-9_]*|[0-9]+|\s+|[^\sA-Za-z0-9_]/g) || [];
  let count = 0;
  for (const lex of lexemes) {
    if (/^\s+$/.test(lex)) count += (lex.match(/\n/g) || []).length + Math.ceil(lex.replace(/\n/g, '').length / 4);
    else if (lex.length === 1) count += 1;
    else count += Math.max(1, Math.ceil(lex.length / 4.2));
  }
  return count;
}

function redactSecrets(text) {
  let redactedCount = 0;
  let out = text;
  for (const rule of SECRET_RULES) {
    out = out.replace(rule.re, (m) => {
      if (m.includes('[REDACTED:')) return m;
      redactedCount++;
      return `[REDACTED:${rule.id}]`;
    });
  }
  return { text: out, redactedCount };
}

function stripCComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:\\])\/\/.*$/gm, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function skeletonize(src, ext) {
  if (ext === 'py') {
    const lines = src.split('\n');
    const out = [];
    for (let i = 0; i < lines.length; i++) {
      const t = lines[i].trim();
      if (/^(?:from\s+|import\s+|@|class\s+|async\s+def\s+|def\s+)/.test(t)) {
        out.push(lines[i]);
        if (/^(?:async\s+def|def)\s+/.test(t)) {
          const indent = lines[i].length - lines[i].trimStart().length;
          out.push(`${' '.repeat(indent + 4)}... # body omitted`);
        }
      }
    }
    return out.join('\n') || src.split('\n').slice(0, 12).join('\n');
  }

  const clean = stripCComments(src);
  const lines = clean.split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const t = line.trim();
    if (!t) { i++; continue; }
    if (/^(?:import|export\s+type|export\s+interface|interface|type\s+|enum|struct|pub\s+struct|trait|use\s+|class|impl)/.test(t)) {
      out.push(line);
      i++;
      continue;
    }
    if (/^(?:export\s+)?(?:default\s+)?(?:pub\s+)?(?:async\s+)?(?:function|fn|func|const\s+\w+\s*=\s*(?:async\s*)?\()/.test(t) && line.includes('{')) {
      let depth = (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
      let j = i + 1;
      while (j < lines.length && depth > 0) {
        depth += (lines[j].match(/\{/g) || []).length - (lines[j].match(/\}/g) || []).length;
        j++;
      }
      const openIdx = line.indexOf('{');
      out.push(`${line.slice(0, openIdx).trimEnd()} { /* ... ${Math.max(0, j - i - 1)} lines omitted */ }`);
      i = j;
      continue;
    }
    if (t === '}' || t === '};') out.push(line);
    i++;
  }
  return out.join('\n') || clean.split('\n').slice(0, 15).join('\n');
}

function walkFiles(rootDir, maxBytes) {
  const results = [];
  function visit(current) {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) visit(path.join(current, entry.name));
        continue;
      }
      const lower = entry.name.toLowerCase();
      const ext = lower.includes('.') ? lower.split('.').pop() : '';
      if (SKIP_FILES.has(lower) || SKIP_EXTS.has(ext)) continue;
      const fullPath = path.join(current, entry.name);
      const stat = fs.statSync(fullPath);
      if (stat.size > maxBytes) continue;
      const content = fs.readFileSync(fullPath, 'utf8');
      if (content.includes('\u0000')) continue;
      results.push({
        relPath: path.relative(rootDir, fullPath).split(path.sep).join('/'),
        ext,
        content,
      });
    }
  }
  visit(rootDir);
  return results.sort((a, b) => a.relPath.localeCompare(b.relPath));
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(`ctxpack — Zero-dependency codebase context packer & secret redactor

Usage:
  ctxpack [dir] [options]

Options:
  -m, --mode <mode>      full | strip-comments | skeleton | map (default: skeleton)
  -f, --format <fmt>     xml | markdown | json (default: xml)
  -o, --output <file>    Write packed output to file instead of stdout
      --no-redact        Disable automatic credential redaction
      --max-kb <n>       Skip files larger than N KB (default: 250)
  -h, --help             Show help
`);
    process.exit(0);
  }

  const targetDir = path.resolve(opts.dir);
  const files = walkFiles(targetDir, opts.maxKb * 1024);
  let origTokens = 0;
  let packedTokens = 0;
  let totalRedacted = 0;

  const packed = files.map((file) => {
    origTokens += estimateTokens(file.content);
    const { text: safe, redactedCount } = opts.redact ? redactSecrets(file.content) : { text: file.content, redactedCount: 0 };
    totalRedacted += redactedCount;

    let body = safe;
    if (opts.mode === 'strip-comments') body = stripCComments(safe);
    else if (opts.mode === 'skeleton') body = skeletonize(safe, file.ext);
    else if (opts.mode === 'map') body = `# ${file.relPath} (${file.content.split('\n').length} lines)`;

    const tok = estimateTokens(body);
    packedTokens += tok;
    return { ...file, body, tokens: tok };
  });

  let output = '';
  if (opts.format === 'json') {
    output = JSON.stringify({ repository: path.basename(targetDir), mode: opts.mode, files: packed }, null, 2);
  } else if (opts.format === 'markdown') {
    output = packed.map((f) => `## \`${f.relPath}\`\n\n\`\`\`${f.ext}\n${f.body}\n\`\`\``).join('\n\n');
  } else {
    output = `<repository name="${path.basename(targetDir)}" mode="${opts.mode}" files="${packed.length}">\n` +
      packed.map((f) => `  <file path="${f.relPath}" tokens="${f.tokens}">\n${f.body}\n  </file>`).join('\n\n') +
      '\n</repository>';
  }

  if (opts.output) {
    fs.writeFileSync(opts.output, output, 'utf8');
  } else {
    process.stdout.write(output + '\n');
  }

  const savedPct = origTokens > 0 ? (((origTokens - packedTokens) / origTokens) * 100).toFixed(1) : '0.0';
  process.stderr.write(
    `[ctxpack] Packed ${packed.length} files (${opts.mode}) | ${origTokens.toLocaleString()} -> ${packedTokens.toLocaleString()} tokens (-${savedPct}%) | ${totalRedacted} secrets redacted\n`
  );
}

main();
