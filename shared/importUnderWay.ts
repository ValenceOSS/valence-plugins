import type { SurfaceBlock } from '@ValenceSDK/surface/SurfaceBlockSchema';

/**
 * The blocks that show an import under way: how far it has got, and that it carries on by itself.
 * A page showing them asks to be drawn again every few seconds, so the bar moves.
 *
 * @param label - What is being imported and how far it has got, in words.
 * @param value - How far it has got, from 0 to 1.
 * @returns The blocks.
 */
const importUnderWay = (label: string, value: number): SurfaceBlock[] => [
  { type: 'progress', label, value: Math.min(1, Math.max(0, value)) },
  {
    type: 'text',
    text: 'This carries on in the background, even after you leave this page.',
    tone: 'muted',
  },
];

export { importUnderWay };
