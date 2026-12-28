import {cancelRender, continueRender, delayRender} from 'remotion';
import type {Font} from './types.ts';

const REMOTION = {delayRender, continueRender, cancelRender};

/**
 * Blocks rendering until every font is ready; a font that cannot load fails the render instead of falling back.
 * Resolves once text can be measured with the fonts.
 */
export const loadFonts = (fonts: Font[], remotion = REMOTION) => {
  const handle = remotion.delayRender('Loading fonts');
  const loads = fonts.map(async ({family, src, descriptors}) => {
    try {
      document.fonts.add(await new FontFace(family, `url("${src}")`, descriptors).load());
    } catch (error) {
      throw new Error(`Cannot load font ${family}: ${error}`);
    }
  });
  return Promise.all(loads).then(
    () => remotion.continueRender(handle),
    (error) => remotion.cancelRender(error),
  );
};
