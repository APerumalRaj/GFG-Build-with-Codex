// Local helper for reviewed text only. No network, account APIs or history scraping.
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const home = dirname(fileURLToPath(import.meta.url));
const cap = 10_000_000;
const warnings = [];
let sourceBytes = 0;

function ensureDirectory(name, create = false) {
  const path = join(home, name);
  if (create && !existsSync(path)) mkdirSync(path, {mode: 0o700});
  if (!lstatSync(path).isDirectory()) throw new Error('Expected a local directory at ' + name);
  return path;
}

function collect(folder, ext) {
  const dir = ensureDirectory(folder);
  const entries = new Map();
  for (const name of readdirSync(dir)) {
    if (['.DS_Store', 'Thumbs.db', 'desktop.ini'].includes(name)) continue;
    if (!/^S[0-9]{3}\.(md|txt)$/.test(name) || !name.endsWith('.' + ext) || name.startsWith('S000')) {
      throw new Error('Unexpected entry in ' + folder + '. Use S001.' + ext + ', S002.' + ext + ' and so on.');
    }
    entries.set(name.slice(0,4), join(dir, name));
  }
  return entries;
}

function read(path, label) {
  const info = lstatSync(path);
  if (!info.isFile()) throw new Error(label + ' must be a regular local file.');
  sourceBytes += info.size;
  if (sourceBytes >= cap) throw new Error('Input reaches the 10 MB limit at ' + label + '. Review duplication. Nothing was removed.');
  const body = new TextDecoder('utf-8', {fatal:true}).decode(readFileSync(path)).replace(/\r\n?/g,'\n');
  if (!body.trim() || body.includes('\x00')) throw new Error(label + ' must contain nonempty UTF-8 text.');
  // A backstop for obvious secrets. A person still needs to review all material.
  if (/(?:-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:sk-[a-zA-Z0-9_-]{20,}|gh[pousr]_[a-zA-Z0-9]{22,}|github_pat_[\w]{22,})|\bBearer\s+[\w.~-]{16,}|(?:password|api[_-]?key|access[_-]?token)\s*[:=]\s*["']?(?!\[?redacted|unavailable)[^\s"']{7,})/i.test(body)) {
    throw new Error('Possible credential in ' + label + '. Review and redact it before exporting.');
  }
  return body;
}

function build() {
  const notes = collect('sessions','md');
  const transcripts = collect('transcripts','txt');
  const ids = [...new Set([...notes.keys(), ...transcripts.keys()])].sort();
  if (!ids.length) throw new Error('No sessions yet. Save the first working chat before exporting.');
  const summary = join(home, 'overview.md');
  let overview = '';
  if (existsSync(summary)) overview = read(summary, 'overview.md');
  else warnings.push('Project overview and stage index unavailable.');
  const sessionNotes = [];
  const appendix = [];
  let expected = 1;
  for (const id of ids) {
    const number = Number(id.slice(1));
    if (number !== expected) warnings.push('Check the gap in session numbering before ' + id + '.');
    expected = number + 1;
    if (notes.has(id)) {
      const note = read(notes.get(id), 'note ' + id);
      sessionNotes.push('## Session ' + id + '\n\n' + note);
    } else warnings.push(id + ' · Session note unavailable.');
    if (transcripts.has(id)) {
      const transcript = read(transcripts.get(id), 'transcript ' + id);
      // Indented code preserves user text as literal text, including Markdown fences.
      appendix.push('## Transcript ' + id + '\n\n' + transcript.split('\n').map(line => '    ' + line).join('\n'));
    } else warnings.push(id + ' · Transcript unavailable.');
  }
  const parts = ['# Codex Evidence Pack', 'GeeksforGeeks · Build with Codex · One-month challenge',
                 notes.size + ' session notes · ' + transcripts.size + ' transcript files'];
  if (warnings.length) parts.push('## Records to check\n\n' + warnings.map(x => '- ' + x).join('\n'));
  if (overview) parts.push(overview);
  if (sessionNotes.length) parts.push('# Session notes', ...sessionNotes);
  if (appendix.length) parts.push('# Conversation appendix', ...appendix);
  const result = parts.join('\n\n') + '\n';
  const bytes = Buffer.byteLength(result);
  if (bytes >= cap) throw new Error('Draft is ' + bytes + ' bytes. It must be below 10,000,000. No content was cut.');
  const output = ensureDirectory('output', true);
  const prefix = warnings.length ? 'INCOMPLETE-' : '';
  for (let i = 1; i < 10000; i++) {
    const dest = join(output, prefix + 'Codex-Evidence-Pack-' + String(i).padStart(3,'0') + '.md');
    try {
      writeFileSync(dest,result,{flag:'wx',mode:0o600});
    } catch (error) {
      if (error.code === 'EEXIST') continue;
      throw error;
    }
    for (const warning of warnings) console.warn(warning);
    console.log('Review draft saved to ' + dest + ' (' + bytes + ' bytes).');
    console.log('Check coverage, personal data, secrets and accepted file type before uploading. No files were sent.');
    return;
  }
  throw new Error('No free output filename. Archive older drafts privately.');
}
try { build(); } catch (error) {
  console.error('Export stopped. ' + error.message);
  process.exitCode = 1;
}
