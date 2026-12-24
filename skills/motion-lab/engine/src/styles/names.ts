// Kept apart from the styles, so the command line can check a name without loading any .tsx file.
export const STYLE_NAMES = ['blueprint', 'whiteboard', 'doodle'] as const;
export type StyleName = (typeof STYLE_NAMES)[number];
