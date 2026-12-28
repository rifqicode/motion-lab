// Loaded by the Remotion CLI that studio-process.ts starts, from the engine folder.
const net = require('node:net');
const {join} = require('node:path');
const {BundlerInternals} = require('@remotion/bundler');
const {Config} = require('@remotion/cli/config');
const {RenderInternals} = require('@remotion/renderer');
const {webpackOverride} = require(join(process.cwd(), 'content.ts'));

const host = '127.0.0.1';
// Studio has no host option; this Remotion internal decides where it listens.
RenderInternals.getPortConfig = () => ({host, hostsToTry: [host]});

// Fails closed if the override above stops working, or anything else opens a port.
const listen = net.Server.prototype.listen;
net.Server.prototype.listen = function (...args) {
  const [first, second] = args;
  const asked = typeof first === 'object' ? first?.host : typeof second === 'string' ? second : undefined;
  if (typeof first !== 'string' && !first?.path && asked !== host)
    throw new Error(`Studio tried to listen on ${asked ?? 'every interface'} instead of only ${host}; Remotion's internals may have changed.`);
  return listen.apply(this, args);
};

// Studio must not outlive a command that was killed.
process.on('disconnect', () => process.exit(1));
process.channel?.unref();

// Studio ignores --bundle-cache and would leave hundreds of MB per video on disk.
const {webpackConfig} = BundlerInternals;
BundlerInternals.webpackConfig = (options) => webpackConfig({...options, enableCaching: false});

const override = webpackOverride(process.env.MOTION_LAB_VIDEO);
Config.overrideWebpackConfig((config) => ({
  ...override(config),
  // Lazy compilation opens a second port.
  experiments: {...config.experiments, lazyCompilation: false},
}));
