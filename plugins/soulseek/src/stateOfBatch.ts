import type { z } from 'zod';
import type { DownloadStatusSchema } from '@ValenceSDK/downloadClients/DownloadStatusSchema';
import type { Batch } from './BatchSchema';
import { isCoverFile } from './isCoverFile';

/**
 * How a batch of downloads is going, as one download: done once every file has finished and every
 * song or book has arrived, a cover picture that did not being no loss, failed once every file has
 * finished and a song or book did not arrive, downloading while any file is coming in, and queued
 * otherwise. A batch slskd queued nothing for has failed.
 *
 * @param batch - The batch, as slskd reports it.
 * @returns How it is going, as the SDK describes a download.
 */
const stateOfBatch = (batch: Batch): z.input<typeof DownloadStatusSchema> => {
  const { transfers } = batch;
  const sizeBytes = transfers.reduce((total, transfer) => total + transfer.size, 0);
  const doneBytes = transfers.reduce((total, transfer) => total + transfer.bytesTransferred, 0);
  const isFinished = (state: string): boolean => state.includes('Completed');
  const songs = transfers.filter((transfer) => !isCoverFile(transfer.filename));
  const needed = songs.length > 0 ? songs : transfers;
  const hasArrived = (state: string): boolean => state.includes('Succeeded');
  const coming = transfers.filter(
    (transfer) => transfer.state.includes('InProgress') || transfer.state.includes('Initializing'),
  );
  const bytesPerSecond = Math.round(
    coming.reduce((total, transfer) => total + transfer.averageSpeed, 0),
  );
  const base = {
    id: batch.id,
    progress: sizeBytes === 0 ? 0 : Math.min(1, doneBytes / sizeBytes),
    sizeBytes: Math.round(sizeBytes),
    doneBytes: Math.round(doneBytes),
  };

  if (
    needed.length > 0 &&
    needed.every((transfer) => hasArrived(transfer.state)) &&
    transfers.every((transfer) => isFinished(transfer.state))
  ) {
    return { ...base, state: 'done', progress: 1 };
  }

  if (transfers.length === 0 || transfers.every((transfer) => isFinished(transfer.state))) {
    const problem = needed.find((transfer) => !hasArrived(transfer.state));

    return {
      ...base,
      state: 'failed',
      failure: {
        reason: 'failed',
        message: problem?.exception ?? problem?.state ?? null,
      },
    };
  }

  return coming.length > 0
    ? {
        ...base,
        state: 'downloading',
        bytesPerSecond,
        secondsLeft:
          bytesPerSecond === 0 ? null : Math.round((sizeBytes - doneBytes) / bytesPerSecond),
      }
    : { ...base, state: 'queued' };
};

export { stateOfBatch };
