import { aHost } from '@Shared/testing/aHost';
import { searchSlskd } from './searchSlskd';
import { SETTINGS } from './testing/SETTINGS';
import { json, slskdAnswers } from './testing/slskdAnswers';

const ASK = { mode: 'music' as const, query: '', artist: 'Björk', album: 'Homogenic', track: null };

const RESPONSES = [
  {
    username: 'someone',
    hasFreeUploadSlot: true,
    queueLength: 0,
    uploadSpeed: 100,
    files: [{ filename: 'Music\\Björk\\Homogenic\\01 Hunter.flac', size: 10, extension: 'flac' }],
  },
];

describe('searchSlskd', () => {
  it('starts a search, looks in until slskd is done, reads the answers and throws it away', async () => {
    let looked = 0;
    const { asked, answers } = slskdAnswers({
      'POST /searches': json(200, { id: 's1', isComplete: false }),
      'GET /searches/s1': () => {
        looked += 1;

        return json(200, { id: 's1', isComplete: looked >= 2 });
      },
      'GET /searches/s1/responses': json(200, RESPONSES),
      'DELETE /searches/s1': json(204, null),
    });
    const { host } = aHost({ settings: SETTINGS, answers });

    const found = await searchSlskd(host, ASK);

    expect(found).toEqual({
      releases: [expect.objectContaining({ title: 'Björk - Homogenic [FLAC]', files: 1 })],
    });
    expect(JSON.parse(asked[0]?.body ?? '{}')).toMatchObject({
      searchText: 'Björk Homogenic',
      searchTimeout: 5000,
    });
    expect(asked[0]?.url).toBe('http://slskd.lan:5030/api/v0/searches');
    expect(host.time.wait).toHaveBeenCalledTimes(2);
    expect(asked.map((one) => one.method).at(-1)).toBe('DELETE');
  });

  it('stops a search still going once its time is up, and keeps what it found', async () => {
    const { asked, answers } = slskdAnswers({
      'POST /searches': json(200, { id: 's1', isComplete: false }),
      'GET /searches/s1': json(200, { id: 's1', isComplete: false }),
      'PUT /searches/s1': json(200, null),
      'GET /searches/s1/responses': json(200, RESPONSES),
    });
    const { host } = aHost({ settings: SETTINGS, answers });

    expect(await searchSlskd(host, ASK)).toMatchObject({ releases: [{ files: 1 }] });
    expect(asked.some((one) => one.method === 'PUT')).toBe(true);
    expect(host.time.wait).toHaveBeenCalledTimes(8);
  });

  it('says so where it is not set up, busy with another search, or out of reach', async () => {
    expect(await searchSlskd(aHost().host, ASK)).toEqual({
      refused: { reason: 'notSetUp', message: null },
    });
    expect(
      await searchSlskd(
        aHost({
          settings: SETTINGS,
          answers: slskdAnswers({ 'POST /searches': json(429, 'busy') }).answers,
        }).host,
        ASK,
      ),
    ).toEqual({ refused: { reason: 'limitReached', message: null } });
    expect(
      await searchSlskd(
        aHost({
          settings: SETTINGS,
          answers: slskdAnswers({ 'POST /searches': json(500, 'no') }).answers,
        }).host,
        ASK,
      ),
    ).toEqual({ refused: { reason: 'unavailable', message: null } });
  });
});
