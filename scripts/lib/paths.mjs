// Project root and script paths shared by every script that reads or writes `.site-refs/`.
// If the working directory is inside a `.site-refs` folder (any ancestor named that), the project root is the
// parent of the outermost one, so `.site-refs/.site-refs` is never created. Script paths follow the path the user invoked (symlink kept).
import { resolve, join, dirname, isAbsolute, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export function projectRoot(cwd = process.cwd()) {
  const parts = resolve(cwd).split(sep); const i = parts.indexOf('.site-refs');
  return i === -1 ? resolve(cwd) : (parts.slice(0, i).join(sep) || sep);
}
// A user-given or default path: absolute stays; relative `.site-refs/...` is taken from the project root; anything else from cwd.
export function resolveOut(p) {
  if (isAbsolute(p)) return resolve(p);
  const root = projectRoot(), first = p.split(/[\\/]/).filter((s) => s && s !== '.')[0];
  return first === '.site-refs' ? resolve(root, p) : resolve(p);
}
export const siteRefs = (...sub) => join(projectRoot(), '.site-refs', ...sub);
// Skill scripts dir as the user invoked it: process.argv[1] resolved WITHOUT realpath when it ends in scripts/<file>.mjs
// (so a symlinked ~/.claude/skills/website-from-references shows up in hints), else from import.meta.url.
const REAL_DIR = dirname(dirname(fileURLToPath(import.meta.url)));
const invoked = process.argv[1] ? resolve(process.argv[1]) : '';
export const SCRIPTS_DIR = /[\\/]scripts[\\/][^\\/]+\.mjs$/.test(invoked) ? dirname(invoked) : REAL_DIR;
// Absolute path of a skill script, for hints that tell the reader to run it.
export const scriptPath = (name) => join(SCRIPTS_DIR, name);
export const scriptCmd = (name) => `node ${scriptPath(name)}`;
