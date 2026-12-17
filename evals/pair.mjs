import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';

function need(condition, message) {
  if (!condition) throw new Error(message);
}
function dir(path) {
  need(lstatSync(path).isDirectory(), 'Expected a directory without symlinks');
  return realpathSync(path);
}
function file(root, name) {
  const path = join(root, name);
  const st = lstatSync(path);
  need(st.isFile() && st.nlink === 1 && st.size > 0, 'Invalid file ' + name);
  return readFileSync(path);
}
const json = (root, name) => JSON.parse(file(root, name).toString('utf8'));
const digest = data => createHash('sha256').update(data).digest('hex');
const long = value => typeof value === 'string' && value.trim().length >= 12;
const axes = ['composition','sequence','mobile','motion'];

function compare(left, right, run) {
  const roots = [dir(left),dir(right)];
  need(roots[0] !== roots[1], 'Two independent runs required');
  const styles = roots.map(root => json(root,'style.json'));
  need(styles[0].style && styles[0].style === styles[1].style, 'Different profiles');
  need(styles[0].motionRequest === styles[1].motionRequest, 'Different motion requests');
  for (const name of ['brief.md','conditions.json']) {
    need(file(roots[0],name).equals(file(roots[1],name)), 'Different ' + name);
  }
  const packet = dir(run);
  const key = json(packet,'key.json');
  need(['left/right','right/left'].includes([key.A,key.B].join('/')), 'Invalid mapping');
  const review = json(packet,'review.json');
  const hashes = {};
  for (const label of ['A','B']) {
    const source = dir(join(roots[key[label]==='left'?0:1],'pair'));
    const blind = dir(join(dir(join(packet,'judge')),label));
    hashes[label] = Array.from({length:6},(_,i) => {
      const name = '0'+(i+1)+'.jpg';
      const original = digest(file(source,name));
      need(original === digest(file(blind,name)), 'Capture changed ' + label + name);
      return original;
    });
    const row = review[label];
    need(typeof row?.profile === 'string' && typeof row.task === 'boolean' && long(row.evidence), 'Incomplete assessment ' + label);
  }
  const changed = [];
  for (const axis of axes) {
    const row = review[axis];
    need(typeof row?.different === 'boolean' && long(row.A) && long(row.B), 'Missing evidence for ' + axis);
    const frames = axis==='mobile' ? [1] : axis==='motion' ? [2,3,4,5] : [0];
    if (row.different) {
      need(frames.some(i => hashes.A[i] !== hashes.B[i]), 'Identical evidence for ' + axis);
      changed.push(axis);
    }
  }
  const fit = ['A','B'].every(k => review[k].profile === styles[0].style && review[k].task);
  const structural = changed.includes('sequence') && (changed.includes('composition') || changed.includes('mobile'));
  const status = !fit ? 'PROFILE_OR_TASK_MISS' : structural ? 'DISTINCT' : 'TOO_SIMILAR';
  console.log(JSON.stringify({status,changed,source:'blind human or agent review'},null,2));
  if (status!=='DISTINCT') process.exitCode = 2;
}
try {
  need(process.argv.length===5,'Usage: node evals/pair.mjs LEFT/.site-refs RIGHT/.site-refs RUN');
  compare(...process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
