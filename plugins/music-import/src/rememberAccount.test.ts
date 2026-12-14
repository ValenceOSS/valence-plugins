import { aHost } from '@Shared/testing/aHost';
import { rememberAccount } from './rememberAccount';

const answering = (me: object) => () => ({ status: 200, text: JSON.stringify(me) });

describe('rememberAccount', () => {
  it('keeps the name somebody shows on Spotify, or their user id where they show none', async () => {
    const connections = { 'p1:spotify': { accessToken: 's', account: null } };
    const named = aHost({ connections, answers: answering({ id: 'u1', display_name: 'Ada' }) });
    const unnamed = aHost({ connections, answers: answering({ id: 'u1', display_name: null }) });

    expect(await rememberAccount(named.host, 'p1')).toBe('Ada');
    expect(named.stored.get('account:p1')).toBe('Ada');
    expect(await rememberAccount(unnamed.host, 'p1')).toBe('u1');
  });

  it('asks nothing where Spotify is not connected', async () => {
    const { host } = aHost();

    expect(await rememberAccount(host, 'p1')).toBeNull();
    expect(host.http.fetch).not.toHaveBeenCalled();
  });
});
