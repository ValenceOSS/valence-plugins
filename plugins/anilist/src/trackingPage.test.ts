import type { SurfaceBlock } from '@ValenceSDK/surface/SurfaceBlockSchema';
import { SurfaceSchema } from '@ValenceSDK/surface/SurfaceSchema';
import { aHost } from '@Shared/testing/aHost';
import { actOnTracking } from './actOnTracking';
import { carryOnTracking } from './carryOnTracking';
import { IMPORTING } from './IMPORTING';
import { renderTracking } from './renderTracking';
import { aniListAnswers } from './testing/aniListAnswers';
import { anAniListEntry } from './testing/anAniListEntry';
import { exampleLibrary } from './testing/exampleLibrary';

const NOW = new Date('2026-09-28T12:00:00.000Z');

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

describe('the tracking page', () => {
  it('asks an administrator for client ids before anything can be connected', async () => {
    const { host } = aHost();
    const page = SurfaceSchema.parse(await renderTracking(contextFor(host)));
    const blocks = flatten(page.blocks);

    expect(blocks.filter((block) => block.type === 'notice')).toHaveLength(2);
    expect(blocks.some((block) => block.type === 'button' && block.action.id === 'import')).toBe(
      false,
    );
  });

  it('offers to connect a list once its client id is set, and to import once connected', async () => {
    const { host } = aHost({
      settings: { anilistClientId: 'id', malClientId: 'id' },
      connections: { 'p1:anilist': { accessToken: 'a', account: 'marques' } },
    });
    const blocks = flatten(SurfaceSchema.parse(await renderTracking(contextFor(host))).blocks);

    expect(blocks).toContainEqual({
      type: 'button',
      label: 'Connect MyAnimeList',
      action: { id: 'valence.accounts.connect', payload: { provider: 'mal' } },
      icon: 'link',
    });
    expect(blocks).toContainEqual(
      expect.objectContaining({ type: 'row', label: 'AniList', detail: 'Connected as marques' }),
    );
    expect(blocks).toContainEqual(
      expect.objectContaining({ type: 'button', label: 'Import my lists' }),
    );
  });

  it('imports in the background, redrawing as it goes, then shows how it went and what was not found', async () => {
    const { host } = aHost({
      settings: { anilistClientId: 'id' },
      connections: { 'p1:anilist': { accessToken: 'a', account: null } },
      answers: aniListAnswers([anAniListEntry(), anAniListEntry({ id: 1, title: 'Nowhere' })]),
      library: exampleLibrary(),
    });
    const started = SurfaceSchema.parse(
      await actOnTracking(contextFor(host), { action: { id: 'import' }, fields: {} }, NOW),
    );

    expect(started.redrawAfterSeconds).toBe(5);
    expect(flatten(started.blocks)).toContainEqual(
      expect.objectContaining({ type: 'progress', value: 0 }),
    );
    expect(
      flatten(started.blocks).some(
        (block) => block.type === 'button' && block.label !== 'Connect MyAnimeList',
      ),
    ).toBe(false);
    expect(host.jobs.enqueue).toHaveBeenCalledWith('carry-on', null, {
      key: 'carry-on:p1',
      profileId: 'p1',
      afterSeconds: 0,
    });

    await carryOnTracking(aCarryOnJob(host), NOW);

    const done = SurfaceSchema.parse(await renderTracking(contextFor(host)));
    const blocks = flatten(done.blocks);

    expect(done.redrawAfterSeconds).toBeUndefined();
    expect(blocks).toContainEqual(expect.objectContaining({ type: 'notice', tone: 'success' }));
    expect(blocks).toContainEqual({
      type: 'list',
      title: 'Not found in your library',
      rows: [{ type: 'row', label: 'Nowhere' }],
    });
    expect(host.jobs.enqueue).toHaveBeenCalledTimes(1);
  });

  it('carries a long import on a step at a time, queuing each next step until it is done', async () => {
    const { host } = aHost({
      connections: { 'p1:anilist': { accessToken: 'a', account: null } },
      answers: aniListAnswers(
        Array.from({ length: 10 }, (_, at) => anAniListEntry({ id: at + 1 })),
      ),
    });

    await actOnTracking(contextFor(host), { action: { id: 'import' }, fields: {} }, NOW);
    await carryOnTracking(aCarryOnJob(host), NOW);

    expect(flatten((await renderTracking(contextFor(host))).blocks)).toContainEqual(
      expect.objectContaining({ type: 'progress', value: 0.8 }),
    );
    expect(host.jobs.enqueue).toHaveBeenLastCalledWith('carry-on', null, {
      key: 'carry-on:p1',
      profileId: 'p1',
      afterSeconds: 5,
    });

    await carryOnTracking(aCarryOnJob(host), NOW);

    expect(flatten((await renderTracking(contextFor(host))).blocks)).toContainEqual(
      expect.objectContaining({ type: 'notice', tone: 'success' }),
    );
    expect(host.jobs.enqueue).toHaveBeenCalledTimes(2);
  });

  it('queues the next step to wait its turn where another step holds the import', async () => {
    const { host, stored } = aHost();

    stored.set('import:p1', {
      entries: [
        {
          provider: 'anilist',
          id: '1',
          anilistId: '1',
          malId: null,
          titles: ['Somewhere'],
          year: null,
          progress: 1,
          episodes: 12,
          status: 'watching',
        },
      ],
      next: 0,
      matched: 0,
      marked: 0,
      unmatched: [],
      startedAt: NOW.toISOString(),
      finishedAt: null,
      isLinked: true,
    });
    IMPORTING.add('p1');

    try {
      await carryOnTracking(aCarryOnJob(host), NOW);
    } finally {
      IMPORTING.delete('p1');
    }

    expect(stored.get('import:p1')).toMatchObject({ next: 0 });
    expect(host.jobs.enqueue).toHaveBeenCalledWith('carry-on', null, {
      key: 'carry-on:p1',
      profileId: 'p1',
      afterSeconds: 5,
    });
    expect((await renderTracking(contextFor(host))).redrawAfterSeconds).toBeUndefined();
  });

  it('queues no step where there is no import to carry on', async () => {
    const { host } = aHost();

    await carryOnTracking(aCarryOnJob(host), NOW);
    await carryOnTracking(
      { valence: host, job: { ...aCarryOnJob(host).job, profileId: null } },
      NOW,
    );

    expect(host.jobs.enqueue).not.toHaveBeenCalled();
  });

  it('saves the choice to pass progress back as soon as it is switched', async () => {
    const { host, stored } = aHost();
    const blocks = flatten((await renderTracking(contextFor(host))).blocks);

    expect(blocks).toContainEqual(
      expect.objectContaining({ type: 'toggle', field: 'twoWay', action: { id: 'save' } }),
    );
    expect(blocks.some((block) => block.type === 'button' && block.label === 'Save')).toBe(false);

    await actOnTracking(contextFor(host), { action: { id: 'save' }, fields: { twoWay: false } });

    expect(stored.get('preferences:p1')).toEqual({ twoWay: false });
  });

  it('asks AniList who is connected where Valence doesn’t know, and keeps the name', async () => {
    const { host, stored } = aHost({
      connections: { 'p1:anilist': { accessToken: 'a', account: null } },
      answers: aniListAnswers([]),
    });

    expect(flatten((await renderTracking(contextFor(host))).blocks)).toContainEqual(
      expect.objectContaining({ type: 'row', label: 'AniList', detail: 'Connected as marques' }),
    );
    expect(stored.get('account:p1:anilist')).toBe('marques');
  });

  it('offers to disconnect a connected list through Valence, from a button of its own', async () => {
    const { host } = aHost({ connections: { 'p1:mal': { accessToken: 'm', account: 'kept' } } });
    const blocks = flatten((await renderTracking(contextFor(host))).blocks);

    expect(blocks).toContainEqual(
      expect.objectContaining({
        type: 'row',
        label: 'MyAnimeList',
        detail: 'Connected as kept',
        actionLabel: 'Disconnect',
        action: expect.objectContaining({
          id: 'valence.accounts.disconnect',
          payload: { provider: 'mal' },
        }),
      }),
    );
  });
});
