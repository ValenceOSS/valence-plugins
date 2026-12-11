import type { Batch } from './BatchSchema';
import { stateOfBatch } from './stateOfBatch';

const aBatch = (states: string[], transferred = 50, names: string[] = []): Batch => ({
  id: 'batch-1',
  username: 'someone',
  transfers: states.map((state, at) => ({
    id: `t${at.toString()}`,
    filename: names[at] ?? `Music\\Album\\0${at.toString()} Song.flac`,
    state,
    size: 100,
    bytesTransferred: transferred,
    averageSpeed: 10,
    exception: null,
  })),
});

describe('stateOfBatch', () => {
  it('is done once every file has arrived', () => {
    expect(
      stateOfBatch(aBatch(['Completed, Succeeded', 'Completed, Succeeded'], 100)),
    ).toMatchObject({
      id: 'batch-1',
      state: 'done',
      progress: 1,
      sizeBytes: 200,
    });
  });

  it('says when it waits on the person sharing it, and how far along their queue', () => {
    const remote = aBatch(['Queued, Remotely', 'Queued, Remotely'], 0);

    expect(stateOfBatch(remote)).toMatchObject({ state: 'queued', sharerQueue: { place: null } });
    expect(
      stateOfBatch({
        ...remote,
        transfers: remote.transfers.map((transfer, at) => ({
          ...transfer,
          placeInQueue: at === 0 ? 7 : 4,
        })),
      }),
    ).toMatchObject({ sharerQueue: { place: 4 } });
    expect(stateOfBatch(aBatch(['Queued, Locally'], 0))).toMatchObject({
      state: 'queued',
      sharerQueue: null,
    });
  });

  it('is done once every song has arrived, whether or not its cover did', () => {
    const names = ['Music\\Album\\01 Song.flac', 'Music\\Album\\cover.jpg'];

    expect(
      stateOfBatch(aBatch(['Completed, Succeeded', 'Completed, Rejected'], 100, names)).state,
    ).toBe('done');
    expect(
      stateOfBatch(aBatch(['Completed, Succeeded', 'Completed, TimedOut'], 100, names)).state,
    ).toBe('done');
    expect(
      stateOfBatch(aBatch(['Completed, Rejected', 'Completed, Succeeded'], 100, names)).state,
    ).toBe('failed');
  });

  it('is done while a cover still waits in a queue, and waits only for one coming in', () => {
    const names = ['Music\\Album\\01 Song.flac', 'Music\\Album\\cover.jpg'];

    expect(
      stateOfBatch(aBatch(['Completed, Succeeded', 'Queued, Remotely'], 100, names)),
    ).toMatchObject({ state: 'done', progress: 1 });
    expect(
      stateOfBatch(aBatch(['Completed, Succeeded', 'Queued, Locally'], 100, names)).state,
    ).toBe('done');
    expect(stateOfBatch(aBatch(['Completed, Succeeded', 'Requested'], 100, names)).state).toBe(
      'done',
    );
    expect(stateOfBatch(aBatch(['Completed, Succeeded', 'InProgress'], 100, names)).state).toBe(
      'downloading',
    );
    expect(stateOfBatch(aBatch(['Completed, Succeeded', 'Initializing'], 100, names)).state).toBe(
      'downloading',
    );
  });

  it('holds nothing back for a cue sheet, a log, notes or any other picture', () => {
    const names = [
      'Music\\Album\\01 Song.flac',
      'Music\\Album\\Album.cue',
      'Music\\Album\\Album.log',
      'Music\\Album\\info.nfo',
      'Music\\Album\\readme.txt',
      'Music\\Album\\Scans\\back.png',
    ];

    expect(
      stateOfBatch(
        aBatch(
          [
            'Completed, Succeeded',
            'Queued, Remotely',
            'Completed, Errored',
            'Requested',
            'Queued, Locally',
            'Completed, Rejected',
          ],
          100,
          names,
        ),
      ).state,
    ).toBe('done');
  });

  it('is done once a book has arrived, whether or not its cover did', () => {
    const names = ['Books\\Dune\\Dune.epub', 'Books\\Dune\\cover.jpg'];

    expect(
      stateOfBatch(aBatch(['Completed, Succeeded', 'Queued, Remotely'], 100, names)).state,
    ).toBe('done');
  });

  it('waits on the songs, not the cover, before saying how it is going', () => {
    const names = ['Music\\Album\\01 Song.flac', 'Music\\Album\\cover.jpg'];

    expect(
      stateOfBatch(aBatch(['Completed, Rejected', 'Queued, Remotely'], 100, names)),
    ).toMatchObject({ state: 'failed', failure: { message: 'Completed, Rejected' } });
    expect(stateOfBatch(aBatch(['InProgress', 'Completed, Succeeded'], 50, names)).state).toBe(
      'downloading',
    );
    expect(
      stateOfBatch(aBatch(['Queued, Remotely', 'Completed, Succeeded'], 0, names)),
    ).toMatchObject({ state: 'queued', sharerQueue: { place: null } });
  });

  it('waits on every file of a batch that has neither songs nor books', () => {
    const names = ['Stuff\\notes.txt', 'Stuff\\cover.jpg'];

    expect(
      stateOfBatch(aBatch(['Completed, Succeeded', 'Queued, Remotely'], 100, names)).state,
    ).toBe('queued');
    expect(
      stateOfBatch(aBatch(['Completed, Succeeded', 'Completed, Succeeded'], 100, names)).state,
    ).toBe('done');
  });

  it('is downloading while a file is coming in, saying how fast and how long', () => {
    expect(stateOfBatch(aBatch(['InProgress', 'Queued, Remotely']))).toMatchObject({
      state: 'downloading',
      progress: 0.5,
      bytesPerSecond: 10,
      secondsLeft: 10,
    });
  });

  it('is queued while every file waits', () => {
    expect(stateOfBatch(aBatch(['Queued, Remotely', 'Requested'], 0))).toMatchObject({
      state: 'queued',
      progress: 0,
    });
  });

  it('has failed once every file is finished and one did not arrive, or nothing was queued', () => {
    expect(stateOfBatch(aBatch(['Completed, Succeeded', 'Completed, Rejected']))).toMatchObject({
      state: 'failed',
      failure: { reason: 'failed', message: 'Completed, Rejected' },
    });
    expect(stateOfBatch(aBatch([]))).toMatchObject({ state: 'failed' });
  });
});
