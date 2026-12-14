import type { JobContext } from '@ValenceSDK/host/PluginDefinition';
import { carryOnLater } from '@Shared/carryOnLater';
import { continueMusicImport } from './continueMusicImport';
import { IMPORTING } from './IMPORTING';
import { readMusicImportJob } from './readMusicImportJob';

/**
 * The job that carries somebody's playlist import on by a few songs, and queues the next step while
 * there are more. A step that moved nothing ends the run, and the 15-minute run picks the import up
 * again; one that found another step already under way waits its turn.
 *
 * @param context - The host and the job, with whose import it is.
 * @param now - The time now.
 */
const carryOnImport = async (
  { valence, job }: JobContext,
  now: Date = new Date(),
): Promise<void> => {
  if (job.profileId === null) {
    return;
  }

  const before = await readMusicImportJob(valence, job.profileId);
  const wasBusy = IMPORTING.has(job.profileId);
  const after = await continueMusicImport(valence, job.profileId, now);
  const isBusy = wasBusy || IMPORTING.has(job.profileId);

  if (after !== null && after.finishedAt === null && (isBusy || after.next !== before?.next)) {
    await carryOnLater(valence, job.profileId);
  }
};

export { carryOnImport };
