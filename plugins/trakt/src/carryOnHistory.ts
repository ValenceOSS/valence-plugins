import type { JobContext } from '@ValenceSDK/host/PluginDefinition';
import { carryOnLater } from '@Shared/carryOnLater';
import { continueHistoryJob } from './continueHistoryJob';
import { IMPORTING } from './IMPORTING';
import { readHistoryJob } from './readHistoryJob';

/**
 * The job that carries somebody's import on by a few pages, and queues the next step while there
 * is more to read. A step that moved nothing, because Trakt is no longer connected or nothing could
 * be done just now, ends the run, and the hourly sync picks the import up again; one that found
 * another step already under way waits its turn.
 *
 * @param context - The host and the job, with whose import it is.
 * @param now - The time now.
 */
const carryOnHistory = async (
  { valence, job }: JobContext,
  now: Date = new Date(),
): Promise<void> => {
  if (job.profileId === null) {
    return;
  }

  const guard = `import:${job.profileId}`;
  const before = await readHistoryJob(valence, 'import', job.profileId);
  const wasBusy = IMPORTING.has(guard);
  const after = await continueHistoryJob(valence, 'import', job.profileId, now);
  const isBusy = wasBusy || IMPORTING.has(guard);

  if (after !== null && after.finishedAt === null && (isBusy || after.page !== before?.page)) {
    await carryOnLater(valence, job.profileId);
  }
};

export { carryOnHistory };
