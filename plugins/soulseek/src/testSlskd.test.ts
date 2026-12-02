import { aHost } from '@Shared/testing/aHost';
import { testSlskd } from './testSlskd';
import { SETTINGS } from './testing/SETTINGS';
import { json, slskdAnswers } from './testing/slskdAnswers';

const tried = (routes: Parameters<typeof slskdAnswers>[0]) =>
  testSlskd(aHost({ settings: SETTINGS, answers: slskdAnswers(routes).answers }).host);

describe('testSlskd', () => {
  it('reads its version, and says when it is not signed in to Soulseek', async () => {
    expect(
      await tried({
        'GET /application/version': json(200, '0.26.2'),
        'GET /server': json(200, { state: 'Connected, LoggedIn' }),
      }),
    ).toEqual({ version: '0.26.2', note: null });
    expect(
      await tried({
        'GET /application/version': json(200, '0.26.2'),
        'GET /server': json(200, { state: 'Disconnected' }),
      }),
    ).toEqual({ version: '0.26.2', note: 'slskd is running but not signed in to Soulseek.' });
  });

  it('says a key slskd turns down is a setup problem, and silence is out of reach', async () => {
    expect(await tried({ 'GET /application/version': json(401, '') })).toMatchObject({
      refused: { reason: 'notSetUp' },
    });
    expect(await tried({})).toEqual({ refused: { reason: 'unavailable', message: null } });
    expect(await testSlskd(aHost().host)).toEqual({
      refused: { reason: 'notSetUp', message: null },
    });
  });
});
