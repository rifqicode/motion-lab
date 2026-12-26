import {createContext, useContext} from 'react';
import type {Style} from '../styles/types.ts';

/** The style of the video, and when its fonts are ready. */
export const StyleContext = createContext<{style: Style; fontsReady: Promise<void>}>(null!);
export const useStyle = () => useContext(StyleContext).style;
export const useFontsReady = () => useContext(StyleContext).fontsReady;
