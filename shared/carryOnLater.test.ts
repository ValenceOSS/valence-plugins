import { aHost } from './testing/aHost';
import { carryOnLater } from './carryOnLater';

describe('carryOnLater', () => {
  it('queues one step of somebody’s import at a time, after a short wait or the one asked for', async () => {
    const { host: valence } = aHost();

    await carryOnLater(valence, 'p1');
    await carryOnLater(valence, 'p1', 0);

    expect(valence.jobs.enqueue).toHaveBeenNthCalledWith(1, 'carry-on', null, {
      key: 'carry-on:p1',
      profileId: 'p1',
      afterSeconds: 5,
    });
    expect(valence.jobs.enqueue).toHaveBeenNthCalledWith(2, 'carry-on', null, {
      key: 'carry-on:p1',
      profileId: 'p1',
      afterSeconds: 0,
    });
  });
});
