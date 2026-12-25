// Usage: npm run render -- <video-folder>
//        npm run render -- <spec.json> <style> [output-dir]
import {spawnSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {loadSpec, userPath} from './cli.ts';
import {STYLE_NAMES} from './src/styles/names.ts';

const [specPath, style, outArg] = process.argv.slice(2);
if (!specPath) {
  console.error('Usage: npm run render -- <video-folder>\n       npm run render -- <spec.json> <style> [output-dir]');
  process.exit(2);
}

if (!style) {
  // Loaded only here, because Remotion's bundler is slow to import.
  const {renderContent} = await import('./content.ts');
  try {
    console.log(await renderContent(userPath(specPath)));
    process.exit(0);
  } catch (error) {
    console.error(`Render failed; the previous video was not changed.\n${(error as Error).message}`);
    process.exit(1);
  }
}

if (!(STYLE_NAMES as readonly string[]).includes(style)) {
  console.error(`Unknown style "${style}". Available styles: ${STYLE_NAMES.join(', ')}`);
  process.exit(2);
}

const spec = loadSpec(specPath);
const engine = import.meta.dirname;
const outDir = outArg ? userPath(outArg) : resolve(engine, 'out', spec.id);
const output = join(outDir, `${style}.mp4`);
const partial = join(outDir, `.${style}.partial.mp4`);
const temp = mkdtempSync(join(tmpdir(), 'motion-lab-'));
const props = join(temp, 'props.json');
mkdirSync(outDir, {recursive: true});
writeFileSync(props, JSON.stringify({spec, style}));

const result = spawnSync(
  join(engine, 'node_modules/.bin/remotion'),
  ['render', 'src/index.ts', style, partial, `--props=${props}`, '--concurrency=4', '--log=warn'],
  {cwd: engine, stdio: 'inherit'},
);
rmSync(temp, {recursive: true, force: true});

// Replace the previous video only after a complete render.
if (result.status !== 0) {
  rmSync(partial, {force: true});
  if (result.error) console.error(result.error.message);
  console.error(`Render failed; ${output} was not changed.`);
  process.exit(1);
}
renameSync(partial, output);
console.log(output);
