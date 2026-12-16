import { randomInt } from 'node:crypto';
import { lstatSync, readFileSync, mkdirSync, writeFileSync, realpathSync } from 'node:fs';
import { resolve, join, extname } from 'node:path';

function requireThat(value, error) {
  if (!value) throw new Error(error);
}

function root(path) {
  requireThat(lstatSync(path).isDirectory(), 'Expected a directory, no symlinks');
  return realpathSync(path);
}

function read(rootDir, file) {
  const segments = file.split('/');
  const suffix = extname(file).toLowerCase();
  requireThat(segments.every(part => /^[a-zA-Z0-9_-][a-zA-Z0-9._-]*$/.test(part))
    && ['.md', '.txt', '.jpg', '.jpeg', '.png', '.webp'].includes(suffix), 'Invalid evidence path or extension');
  let current = rootDir;
  for (const part of segments) {
    current = join(current, part);
    requireThat(!lstatSync(current).isSymbolicLink(), 'No symlinks in evidence');
  }
  const stat = lstatSync(current);
  requireThat(stat.isFile() && stat.nlink === 1 && stat.size > 0, 'Expected a non-empty regular file without links');
  const bytes = readFileSync(current);
  if (suffix === '.md' || suffix === '.txt') {
    const body = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    requireThat(!body.includes(rootDir) && !/(?:https?:\/\/|file:|\]\(|^\s*\/|\s\/(?:Users|home|tmp|private|var)\/|[A-Z]:\\|\x00)/im.test(body),
      'Remove URLs, links and identifying paths from the review copy first');
  }
  return bytes;
}

function prepare(left, right, run, ...files) {
  const dirs = [root(left), root(right)];
  requireThat(dirs[0] !== dirs[1], 'Use different source folders');
  if (!files.length) files.push('direction.md');
  requireThat(new Set(files).size === files.length, 'Duplicate file');
  const packets = dirs.map(dir => files.map(file => read(dir, file)));
  const dest = resolve(run);
  const a = randomInt(2);
  const key = { A: a ? 'right' : 'left', B: a ? 'left' : 'right' };
  const make = path => mkdirSync(path, { mode: 0o700 });
  const put = (path, data) => writeFileSync(path, data, { mode: 0o600, flag: 'wx' });
  make(dest);
  put(join(dest, 'key.json'), JSON.stringify(key));
  const judge = join(dest, 'judge');
  make(judge);
  for (const [label, index] of [['A', a], ['B', 1 - a]]) {
    make(join(judge, label));
    packets[index].forEach((data, i) =>
      put(join(judge, label, String(i + 1).padStart(2, '0') + extname(files[i]).toLowerCase()), data));
  }
  console.log('Prepared judge/A and judge/B. Give only judge/ and the shared brief to the evaluator.');
}

const [command, ...args] = process.argv.slice(2);
try {
  if (command === 'prepare' && args.length >= 3) prepare(...args);
  else if (command === 'reveal' && args.length === 2 && ['A', 'B', 'tie'].includes(args[1])) {
    const [run, verdict] = args;
    const path = join(root(run), 'key.json');
    requireThat(lstatSync(path).isFile(), 'Invalid key file');
    const key = JSON.parse(readFileSync(path, 'utf8'));
    requireThat(['left/right','right/left'].includes([key.A, key.B].join('/')), 'Invalid mapping');
    console.log(verdict === 'tie' ? 'tie' : key[verdict]);
  } else throw new Error('Usage: prepare LEFT RIGHT RUN [FILE ...] or reveal RUN A|B|tie');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
