import type { JobContext } from '@ValenceSDK/host/PluginDefinition';
import { carryOnLater } from '@Shared/carryOnLater';
import { continueImport } from './continueImport';
import { IMPORTING } from './IMPORTING';
import { readImportJob } from './readImportJob';

/**
 * The job that carries somebody's import on by one step, and queues the next while there is more
 * to do. A step that moved nothing, because nothing could be done for them just now, ends the run,
 * and the hourly sync picks the import up again; one that found another step already under way
 * waits its turn.
 *
 * @param context - The host and the job, with whose import it is.
 * @param now - The time now.
 */
const carryOnTracking = async (
  { valence, job }: JobContext,
  now: Date = new Date(),
): Promise<void> => {
  if (job.profileId === null) {
    return;
  }

  const before = await readImportJob(valence, job.profileId);
  const wasBusy = IMPORTING.has(job.profileId);
  const after = await continueImport(valence, job.profileId, now);
  const isBusy = wasBusy || IMPORTING.has(job.profileId);

  if (after !== null && after.finishedAt === null && (isBusy || after.next !== before?.next)) {
    await carryOnLater(valence, job.profileId);
  }
};

export { carryOnTracking };
