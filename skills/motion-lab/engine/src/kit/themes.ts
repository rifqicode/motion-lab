import {createContext, useContext, type FC} from 'react';
import {DoodleKid} from '../styles/DoodleKid.tsx';
import {C, doodle, font, TINT} from '../styles/doodle.tsx';
import type {CharacterProps, IconProps, PacketProps} from '../styles/types.ts';
import type {ThemeName} from './defineVideo.ts';

/** What stays the same in every video of a channel. */
export type Theme = {
  fontFamily: string;
  /** Resolves once text can be measured. */
  font: Promise<void>;
  colors: {paper: string; surface: string; ink: string; muted: string; highlight: string; good: string; bad: string; warn: string; info: string};
  /** Soft fill per kind of component. */
  tints: Record<IconProps['kind'], string>;
  strokeWidth: number;
  Background: FC;
  Packet: FC<PacketProps>;
  Character: FC<CharacterProps>;
};

export const THEMES: Record<ThemeName, Theme> = {
  doodle: {
    fontFamily: 'Patrick Hand',
    font,
    colors: {paper: C.paper, surface: '#FFFFFF', ink: C.ink, muted: C.gray, highlight: C.mint, good: C.green, bad: C.red, warn: C.orange, info: C.blue},
    tints: TINT,
    strokeWidth: 6,
    Background: doodle.Background,
    Packet: doodle.Packet,
    Character: DoodleKid,
  },
};

export const ThemeContext = createContext<Theme>(THEMES.doodle);
export const useTheme = () => useContext(ThemeContext);
