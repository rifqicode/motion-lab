// Usage: npm run validate -- <spec.json>
import {loadSpec} from './cli.ts';
import {readingWarnings} from './src/spec/reading.ts';
import {totalFrames} from './src/spec/timing.ts';

const [specPath] = process.argv.slice(2);
if (!specPath) {
  console.error('Usage: npm run validate -- <spec.json>');
  process.exit(2);
}

const spec = loadSpec(specPath);
const seconds = totalFrames(spec.scenes, spec.fps) / spec.fps;
console.log(`${specPath}: valid, ${spec.scenes.length} scenes, ${seconds.toFixed(1)}s`);
// Too little reading time does not break the render, so it is not an error.
const warnings = readingWarnings(spec);
if (warnings.length) console.warn(`Warnings:\n${warnings.map((warning) => `- ${warning}`).join('\n')}`);
