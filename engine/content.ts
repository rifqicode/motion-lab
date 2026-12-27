import {spawnSync} from 'node:child_process';
import {existsSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {bundle, type WebpackOverrideFn} from '@remotion/bundler';
import {getCompositions, renderFrames, renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import {voiceStatus} from './tts/script.ts';
import {contrastProblems, findProblems, formatProblem, PROBE_PREFIX, sampleFrames, type Crash, type Outline, type Problem, type Sample} from './src/kit/check.ts';
import {sourceProblems} from './src/kit/source.ts';
import type {Style} from './src/styles/types.ts';

const engine = import.meta.dirname;
const modules = join(engine, 'node_modules');
const kit = join(engine, 'src/kit');

const typecheck = (dir: string, temp: string) => {
  const config = join(temp, 'tsconfig.json');
  writeFileSync(config, JSON.stringify({
    extends: join(engine, 'tsconfig.json'),
    compilerOptions: {
      typeRoots: [join(modules, '@types')],
      paths: {
        'motion-lab': [join(kit, 'index.ts')],
        'motion-lab-content': [join(dir, 'Video.tsx')],
        // The video lives outside the engine; @types goes first, or react resolves to its untyped JavaScript.
        '*': [join(modules, '@types/*'), join(modules, '*')],
      },
    },
    include: [join(kit, 'entry.tsx'), join(kit, 'assets.d.ts'), join(kit, 'voice.d.ts'), dir],
  }));
  const result = spawnSync(join(modules, '.bin/tsc'), ['-p', config, '--pretty', 'false'], {cwd: dir, encoding: 'utf8'});
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Typecheck failed:\n${(result.stdout + result.stderr).trim()}`);
};

/** Webpack settings for the video in dir, shared by everything that bundles it. */
export const webpackOverride = (dir: string): WebpackOverrideFn => (config) => {
  const voiced = existsSync(join(dir, 'voice.json'));
  const voiceFile = (name: string) => (voiced ? join(dir, name) : join(kit, 'noVoice.ts'));
  return {
    ...config,
    // Without this, Studio answers the URL of the audio with its HTML page.
    output: {...config.output, assetModuleFilename: '[contenthash][ext]'},
    resolve: {
      ...config.resolve,
      modules: [modules, 'node_modules'],
      alias: {
        ...config.resolve?.alias,
        'motion-lab$': join(kit, 'index.ts'),
        'motion-lab-content$': join(dir, 'Video.tsx'),
        'motion-lab-voice$': voiceFile('voice.wav'),
        'motion-lab-voice-data$': voiceFile('voice.json'),
      },
    },
  };
};

/** Throws if there is no video in dir, or its voice no longer fits the script. */
export const refuseUnusableFolder = (dir: string) => {
  if (!existsSync(join(dir, 'Video.tsx'))) throw new Error(`${dir}: has no Video.tsx`);
  if (!existsSync(join(dir, 'voice.json'))) return;
  const status = voiceStatus(dir);
  if (!status.current) throw new Error(`The voice is out of date: ${status.reason}. Run \`npm run voice -- ${dir}\` again.`);
};

const bundleContent = (dir: string, temp: string) =>
  bundle({
    entryPoint: join(kit, 'entry.tsx'),
    outDir: join(temp, 'bundle'),
    rootDir: engine,
    webpackOverride: webpackOverride(dir),
    // Every bundle would leave hundreds of MB in node_modules/.cache.
    enableCaching: false,
  });

/** Typechecks and bundles the Video.tsx in dir, and removes all temporary files when use is done. */
const withContent = async <T>(dir: string, use: (serveUrl: string) => Promise<T>): Promise<T> => {
  refuseUnusableFolder(dir);
  // Remotion looks for its browser in the current folder and downloads it again elsewhere.
  process.chdir(engine);
  const temp = mkdtempSync(join(tmpdir(), 'motion-lab-'));
  try {
    typecheck(dir, temp);
    return await use(await bundleContent(dir, temp));
  } finally {
    rmSync(temp, {recursive: true, force: true});
  }
};

const checkSource = (dir: string) =>
  readdirSync(dir, {recursive: true, encoding: 'utf8'})
    .filter((file) => /\.tsx?$/.test(file) && !file.includes('node_modules'))
    .flatMap((file) => sourceProblems(file, readFileSync(join(dir, file), 'utf8')));

type Picture = {frame: number; jpeg: Buffer};

const inspect = async (dir: string, serveUrl: string) => {
  const composition = await selectComposition({serveUrl, id: 'content', logLevel: 'error'});
  const {scenes, fonts, colors} = composition.props as {scenes: Outline; fonts: string[]; colors: Style['colors']};
  const frames = sampleFrames(scenes, composition.fps);
  const samples = new Map<number, Sample>();
  const crashes: Crash[] = [];
  const pictures: Picture[] = [];
  await renderFrames({
    serveUrl, frames, composition: {...composition, props: {...composition.props, check: true}}, inputProps: {check: true},
    outputDir: null, imageFormat: 'jpeg', scale: 0.25, concurrency: 4, logLevel: 'error',
    onStart: () => {}, onFrameUpdate: () => {},
    onFrameBuffer: (jpeg, frame) => void pictures.push({frame, jpeg}),
    onBrowserLog: ({text}) => {
      if (!text.startsWith(PROBE_PREFIX)) return;
      const seen: Sample | Crash = JSON.parse(text.slice(PROBE_PREFIX.length));
      if ('crash' in seen) crashes.push(seen);
      else samples.set(seen.frame, seen);
    },
  });
  // Without this, a check that saw nothing would look like a check that found nothing.
  const unseen = frames.filter((frame) => !samples.has(frame));
  if (unseen.length) throw new Error(`Check did not see frames ${unseen.join(', ')}`);
  const problems = [...checkSource(dir), ...findProblems({scenes, fonts, fps: composition.fps, samples: frames.map((frame) => samples.get(frame)!), crashes}), ...contrastProblems(colors)];
  return {composition, problems, pictures: pictures.sort((a, b) => a.frame - b.frame)};
};

const sheetOf = (pictures: Picture[], fps: number) =>
  `<!doctype html><meta charset="utf-8"><title>Contact sheet</title><style>body{display:flex;flex-wrap:wrap;gap:12px;font:14px sans-serif}figure{margin:0}</style>\n${pictures
    .map(({frame, jpeg}) => `<figure><img src="data:image/jpeg;base64,${jpeg.toString('base64')}"><figcaption>${(frame / fps).toFixed(1)}s</figcaption></figure>`)
    .join('\n')}\n`;

/** Problems of the video in dir. With sheet, also saves its sampled frames to sheet.html for a person to look at. */
export const checkContent = (dir: string, sheet = false): Promise<Problem[]> =>
  withContent(dir, async (serveUrl) => {
    const {composition, problems, pictures} = await inspect(dir, serveUrl);
    if (sheet) writeFileSync(join(dir, 'sheet.html'), sheetOf(pictures, composition.fps));
    return problems;
  });

/** Renders the video in dir, if it has no errors, to video.mp4 next to its code; the previous video is replaced only after a complete render. */
export const renderContent = (dir: string) =>
  withContent(dir, async (serveUrl) => {
    const {composition, problems} = await inspect(dir, serveUrl);
    const errors = problems.filter(({level}) => level === 'error');
    if (errors.length) throw new Error(errors.map(formatProblem).join('\n'));
    const output = join(dir, 'video.mp4');
    const partial = join(dir, '.video.partial.mp4');
    try {
      await renderMedia({serveUrl, composition, codec: 'h264', outputLocation: partial, concurrency: 4, logLevel: 'error'});
      renameSync(partial, output);
    } finally {
      rmSync(partial, {force: true});
    }
    return output;
  });

/** Renders thumbnail.png of the video in dir; the previous one is replaced only after a complete render. */
export const renderThumbnail = (dir: string) =>
  withContent(dir, async (serveUrl) => {
    const composition = (await getCompositions(serveUrl, {logLevel: 'error'})).find(({id}) => id === 'thumbnail');
    if (!composition) throw new Error('A thumbnail needs `intro` in defineVideo.');
    const output = join(dir, 'thumbnail.png');
    const partial = join(dir, '.thumbnail.partial.png');
    try {
      // The last frame, where the character has settled into its pose.
      await renderStill({serveUrl, composition, frame: composition.durationInFrames - 1, output: partial, imageFormat: 'png', logLevel: 'error'});
      renameSync(partial, output);
    } finally {
      rmSync(partial, {force: true});
    }
    return output;
  });
