// Shapes and colors used on the station and in the Flight Manual.
// Color is never the only clue: every color is shown with its name and a shape.

export const SHAPES = ['HEART', 'STAR', 'CIRCLE', 'TRIANGLE', 'SQUARE', 'DIAMOND'] as const;
export type Shape = (typeof SHAPES)[number];

export const COLORS = ['RED', 'BLUE', 'GREEN', 'YELLOW'] as const;
export type ColorName = (typeof COLORS)[number];

export const COLOR_HEX: Record<ColorName, string> = {
  RED: '#E23B3B',
  BLUE: '#2F6FED',
  GREEN: '#23A455',
  YELLOW: '#F2C014',
};

export const SHAPE_SYMBOL: Record<Shape, string> = {
  HEART: '♥',
  STAR: '★',
  CIRCLE: '●',
  TRIANGLE: '▲',
  SQUARE: '■',
  DIAMOND: '◆',
};

const PATHS: Record<Shape, string> = {
  HEART:
    'M50 86 C20 64 8 48 8 32 C8 18 19 9 31 9 C40 9 46 14 50 21 C54 14 60 9 69 9 C81 9 92 18 92 32 C92 48 80 64 50 86 Z',
  STAR: 'M50 6 L62 37 L95 38 L69 58 L79 91 L50 72 L21 91 L31 58 L5 38 L38 37 Z',
  CIRCLE: 'M50 8 A42 42 0 1 1 49.99 8 Z',
  TRIANGLE: 'M50 8 L93 88 L7 88 Z',
  SQUARE: 'M12 12 H88 V88 H12 Z',
  DIAMOND: 'M50 5 L92 50 L50 95 L8 50 Z',
};

/** An SVG shape. fill = 'none' draws an outline only (used in the printed manual). */
export function shapeSvg(shape: Shape, fill: string, opts: { size?: number; stroke?: string; strokeWidth?: number } = {}): string {
  const size = opts.size ?? 100;
  const stroke = opts.stroke ?? '#14213D';
  const sw = opts.strokeWidth ?? 6;
  return `<svg class="shape" viewBox="-4 -4 108 108" width="${size}" height="${size}" aria-label="${shape}" role="img"><path d="${PATHS[shape]}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/></svg>`;
}
