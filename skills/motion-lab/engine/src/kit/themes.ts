import {createContext, useContext} from 'react';
import {blueprint} from '../styles/blueprint.tsx';
import {doodle} from '../styles/doodle.tsx';
import type {Theme} from '../styles/types.ts';
import {whiteboard} from '../styles/whiteboard.tsx';
import type {ThemeName} from './defineVideo.ts';

export const THEMES: Record<ThemeName, Theme> = {doodle, blueprint, whiteboard};

export const ThemeContext = createContext<Theme>(doodle);
export const useTheme = () => useContext(ThemeContext);
