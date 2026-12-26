// The Video.tsx of the video being rendered; the bundler points this name at it.
declare module 'motion-lab-content' {
  const video: import('./defineVideo.ts').Video;
  export default video;
}
