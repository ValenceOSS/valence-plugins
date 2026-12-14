import { SurfaceBlockSchema } from '@ValenceSDK/surface/SurfaceBlockSchema';
import { connectedRow } from './connectedRow';

describe('connectedRow', () => {
  it('says who is connected, and disconnects only from its own button', () => {
    const row = connectedRow('AniList', 'ada', { id: 'valence.accounts.disconnect' });

    expect(row).toEqual({
      type: 'row',
      label: 'AniList',
      detail: 'Connected as ada',
      icon: 'check',
      action: { id: 'valence.accounts.disconnect' },
      actionLabel: 'Disconnect',
    });
    expect(SurfaceBlockSchema.parse(row)).toEqual(row);
  });

  it('says only that it is connected where the name is not known, and keeps a long name in bounds', () => {
    expect(connectedRow('Trakt', null, { id: 'disconnect' }).detail).toBe('Connected');
    expect(connectedRow('Trakt', 'x'.repeat(300), { id: 'disconnect' }).detail).toHaveLength(120);
  });
});
