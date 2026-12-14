import type { SurfaceBlock } from '@ValenceSDK/surface/SurfaceBlockSchema';
import { SurfaceSchema } from '@ValenceSDK/surface/SurfaceSchema';
import { aHost } from '@Shared/testing/aHost';
import { actOnHistory } from './actOnHistory';
import { carryOnHistory } from './carryOnHistory';
import { renderHistory } from './renderHistory';
import { aFilmPlay } from './testing/aTraktPlay';
import { traktAnswers } from './testing/traktAnswers';
import { traktLibrary } from './testing/traktLibrary';

const NOW = new Date('2026-10-05T12:00:00.000Z');

const flatten = (blocks: readonly SurfaceBlock[]): SurfaceBlock[] =>
  blocks.flatMap((block) =>
    block.type === 'section' ? [block, ...flatten(block.children)] : [block],
  );

const contextFor = (host: ReturnType<typeof aHost>['host']) => ({
  valence: host,
  viewer: { profileId: 'p1', isAdmin: false, nodes: [] },
  subject: null,
});

const aCarryOnJob = (host: ReturnType<typeof aHost>['host']) => ({
  valence: host,
  job: { id: 'j1', kind: 'carry-on', attempt: 1, profileId: 'p1' },
});

const blocksOf = async (host: ReturnType<typeof aHost>['host']) =>
  flatten(SurfaceSchema.parse(await renderHistory(contextFor(host))).blocks);

describe('the Trakt page', () => {
  it('asks an administrator for a client id before Trakt can be connected', async () => {
    const { host } = aHost();
    const blocks = await blocksOf(host);

    expect(blocks).toContainEqual(expect.objectContaining({ type: 'notice', title: 'Trakt' }));
    expect(blocks.some((block) => block.type === 'button' && block.label === 'Connect Trakt')).toBe(
      false,
    );
  });

  it('offers to connect once set up, and once connected shows who as and offers an import', async () => {
    const { host, stored } = aHost({ settings: { traktClientId: 'client' } });

    expect(await blocksOf(host)).toContainEqual({
      type: 'button',
      label: 'Connect Trakt',
      action: { id: 'valence.accounts.connect', payload: { provider: 'trakt' } },
      icon: 'link',
    });

    const connected = aHost({
      settings: { traktClientId: 'client' },
      connections: { 'p1:trakt': { accessToken: 't', account: null } },
      answers: traktAnswers([]),
    });
    const blocks = await blocksOf(connected.host);

    expect(blocks).toContainEqual(
      expect.objectContaining({
        type: 'row',
        detail: 'Connected as marques',
        action: expect.objectContaining({ id: 'valence.accounts.disconnect' }),
      }),
    );
    expect(blocks).toContainEqual(
      expect.objectContaining({ type: 'button', label: 'Import my history' }),
    );
    expect(connected.stored.get('account:p1')).toBe('marques');
    expect(stored.has('account:p1')).toBe(false);
  });

  it('imports in the background, then shows how it went and what the library does not have', async () => {
    const { host } = aHost({
      settings: { traktClientId: 'client' },
      connections: { 'p1:trakt': { accessToken: 't', account: null } },
      answers: traktAnswers([
        aFilmPlay(),
        aFilmPlay({ trakt: 2, title: 'Nowhere', tmdb: 1, imdb: null }),
      ]),
      library: traktLibrary(),
    });
    const started = SurfaceSchema.parse(
      await actOnHistory(contextFor(host), { action: { id: 'import' }, fields: {} }, NOW),
    );

    expect(started.redrawAfterSeconds).toBe(5);
    expect(host.jobs.enqueue).toHaveBeenCalledWith('carry-on', null, {
      key: 'carry-on:p1',
      profileId: 'p1',
      afterSeconds: 0,
    });

    await carryOnHistory(aCarryOnJob(host), NOW);

    const blocks = await blocksOf(host);

    expect(blocks).toContainEqual(
      expect.objectContaining({
        type: 'notice',
        tone: 'success',
        text: 'Found 1 of 2 plays in your library and marked 1 watched.',
      }),
    );
    expect(blocks).toContainEqual({
      type: 'list',
      title: 'Not in your library',
      rows: [{ type: 'row', label: 'Nowhere (2021)' }],
    });
    expect(blocks).toContainEqual(
      expect.objectContaining({ type: 'button', label: 'Import again' }),
    );
  });

  it('keeps an import to carry on later where Trakt cannot be reached, and says it carries on', async () => {
    const { host, stored } = aHost({
      settings: { traktClientId: 'client' },
      connections: { 'p1:trakt': { accessToken: 't', account: null } },
      answers: () => ({ status: 502, text: '' }),
    });
    stored.set('account:p1', 'marques');

    await actOnHistory(contextFor(host), { action: { id: 'import' }, fields: {} }, NOW);
    await expect(carryOnHistory(aCarryOnJob(host), NOW)).rejects.toThrow('Trakt answered');

    const blocks = await blocksOf(host);

    expect(blocks).toContainEqual(
      expect.objectContaining({ type: 'progress', label: 'Importing' }),
    );
    expect(blocks).toContainEqual(
      expect.objectContaining({
        type: 'text',
        text: 'This carries on in the background, even after you leave this page.',
      }),
    );
    expect(stored.get('import:p1')).toMatchObject({ finishedAt: null });
  });

  it('saves the choice to send what is finished as soon as it is switched', async () => {
    const { host, stored } = aHost();

    expect(await blocksOf(host)).toContainEqual(
      expect.objectContaining({ type: 'toggle', field: 'twoWay', action: { id: 'save' } }),
    );

    await actOnHistory(contextFor(host), { action: { id: 'save' }, fields: { twoWay: false } });

    expect(stored.get('preferences:p1')).toEqual({ twoWay: false });
  });
});
