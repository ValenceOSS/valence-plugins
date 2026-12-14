import { SurfaceBlockSchema } from '@ValenceSDK/surface/SurfaceBlockSchema';
import { importUnderWay } from './importUnderWay';

describe('importUnderWay', () => {
  it('shows how far an import has got, and that it carries on by itself', () => {
    const blocks = importUnderWay('Importing: 3 of 8 shows', 3 / 8);

    expect(blocks.map((block) => SurfaceBlockSchema.parse(block))).toEqual(blocks);
    expect(blocks[0]).toEqual({ type: 'progress', label: 'Importing: 3 of 8 shows', value: 0.375 });
    expect(blocks[1]).toMatchObject({ type: 'text', tone: 'muted' });
  });

  it('keeps the bar between empty and full', () => {
    expect(importUnderWay('Importing', 1.5)[0]).toMatchObject({ value: 1 });
    expect(importUnderWay('Importing', -1)[0]).toMatchObject({ value: 0 });
  });
});
