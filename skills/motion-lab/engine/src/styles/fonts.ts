import {cancelRender, continueRender, delayRender, staticFile} from 'remotion';

/**
 * Blocks rendering until the bundled font is ready; a missing font fails the render instead of falling back.
 * Resolves once text can be measured with the font.
 */
export const loadFont = (family: string, file: string, descriptors?: FontFaceDescriptors) => {
  const handle = delayRender(`Loading font ${family}`);
  return new FontFace(family, `url(${staticFile(`fonts/${file}`)})`, descriptors)
    .load()
    .then((font) => {
      document.fonts.add(font);
      continueRender(handle);
    })
    .catch((error) => cancelRender(new Error(`Cannot load font ${file}: ${error}`)));
};

// Shared by the hand-drawn themes.
export const patrickHand = loadFont('Patrick Hand', 'PatrickHand-Regular.ttf');
