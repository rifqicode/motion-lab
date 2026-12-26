// voice.wav and voice.json of that video, or '' without them.
declare module 'motion-lab-voice' {
  const src: string;
  export default src;
}
declare module 'motion-lab-voice-data' {
  const data: import('../../tts/script.ts').VoiceData | '';
  export default data;
}
