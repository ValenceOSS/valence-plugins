import { aHost } from '@Shared/testing/aHost';
import { rememberAccount } from './rememberAccount';

describe('rememberAccount', () => {
  it('asks each list who is connected, and keeps the name', async () => {
    const { host, stored } = aHost({
      connections: {
        'p1:anilist': { accessToken: 'a', account: null },
        'p1:mal': { accessToken: 'm', account: null },
      },
      answers: (url, init) =>
        url === 'https://graphql.anilist.co' && (init.body ?? '').includes('Viewer')
          ? { status: 200, text: JSON.stringify({ data: { Viewer: { name: 'ada' } } }) }
          : url === 'https://api.myanimelist.net/v2/users/@me' &&
              init.headers?.['authorization'] === 'Bearer m'
            ? { status: 200, text: JSON.stringify({ id: 1, name: 'grace' }) }
            : { status: 404, text: '' },
    });

    expect(await rememberAccount(host, 'p1', 'anilist')).toBe('ada');
    expect(await rememberAccount(host, 'p1', 'mal')).toBe('grace');
    expect(stored.get('account:p1:anilist')).toBe('ada');
    expect(stored.get('account:p1:mal')).toBe('grace');
  });

  it('keeps nothing where the list is not connected or does not answer', async () => {
    const { host, stored } = aHost({
      connections: { 'p1:mal': { accessToken: 'm', account: null } },
      answers: () => ({ status: 500, text: '' }),
    });

    expect(await rememberAccount(host, 'p1', 'anilist')).toBeNull();
    await expect(rememberAccount(host, 'p1', 'mal')).rejects.toThrow('MyAnimeList answered 500');
    expect(stored.size).toBe(0);
  });

  it('keeps no name that arrives once the list has been connected again', async () => {
    const { host, stored } = aHost({
      connections: { 'p1:anilist': { accessToken: 'b', account: null } },
      answers: () => ({ status: 200, text: JSON.stringify({ data: { Viewer: { name: 'ada' } } }) }),
    });

    vi.mocked(host.accounts.connection).mockResolvedValueOnce({
      accessToken: 'a',
      account: null,
      expiresAt: null,
    });

    expect(await rememberAccount(host, 'p1', 'anilist')).toBeNull();
    expect(stored.size).toBe(0);
  });
});
