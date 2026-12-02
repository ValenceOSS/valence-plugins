import type { Batch } from './BatchSchema';
import { stateOfBatch } from './stateOfBatch';

const aBatch = (states: string[], transferred = 50): Batch => ({
  id: 'batch-1',
  username: 'someone',
  transfers: states.map((state, at) => ({
    id: `t${at.toString()}`,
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
