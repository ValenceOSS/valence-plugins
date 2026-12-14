import type { SurfaceContext } from '@ValenceSDK/host/PluginDefinition';
import type { SurfaceActRequest } from '@ValenceSDK/surface/SurfaceActRequestSchema';
import type { Surface } from '@ValenceSDK/surface/SurfaceSchema';
import { carryOnLater } from '@Shared/carryOnLater';
import { IMPORTING } from './IMPORTING';
import { preferencesKeyFor } from './preferencesKeyFor';
import { readImportJob } from './readImportJob';
import { renderTracking } from './renderTracking';
import { startImport } from './startImport';

/**
 * Queues the next step of somebody's import to run at once, leaving it to the hourly sync where it
 * couldn't be queued.
 *
 * @param context - The host and whose import.
 */
const carryOnSoon = async ({ valence, viewer }: SurfaceContext): Promise<void> => {
  await carryOnLater(valence, viewer.profileId, 0).catch((failure: unknown) => {
    valence.log.warn('Could not queue an anime list import', {
      problem: failure instanceof Error ? failure.message : 'unknown',
    });
  });
};

/**
 * Does what somebody pressed or switched on the tracking page, then shows it again. Importing reads
 * their lists and leaves the matching to a job that carries on in the background, a few shows at a
 * time. Connecting and disconnecting a list are Valence's own actions, handled before the plugin is
 * asked.
 *
 * @param context - The host and who pressed it.
 * @param request - What they pressed, and the page's fields.
 * @param now - The time now.
 * @returns The page as it now stands.
 */
const actOnTracking = async (
  context: SurfaceContext,
  request: SurfaceActRequest,
  now: Date = new Date(),
): Promise<Surface> => {
  const { valence, viewer } = context;

  if (request.action.id === 'save') {
    await valence.storage.set(preferencesKeyFor(viewer.profileId), {
      twoWay: request.fields['twoWay'] === true,
    });
  } else if (request.action.id === 'import' && !IMPORTING.has(viewer.profileId)) {
    const running = await readImportJob(valence, viewer.profileId);

    if (running === null || running.finishedAt !== null) {
      await startImport(valence, viewer.profileId, now);
    }

    await carryOnSoon(context);
  } else if (request.action.id === 'continue') {
    await carryOnSoon(context);
  }

  return renderTracking(context);
};

export { actOnTracking };
