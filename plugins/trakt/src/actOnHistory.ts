import type { SurfaceContext } from '@ValenceSDK/host/PluginDefinition';
import type { SurfaceActRequest } from '@ValenceSDK/surface/SurfaceActRequestSchema';
import type { Surface } from '@ValenceSDK/surface/SurfaceSchema';
import { carryOnLater } from '@Shared/carryOnLater';
import { renderHistory } from './renderHistory';
import { startHistoryJob } from './startHistoryJob';

/**
 * Does what somebody pressed or switched on the Trakt page, then shows it again, with a sentence
 * where the import could not be started. An import is started here and carried on by a job in the
 * background, a few pages at a time. Connecting and disconnecting are Valence's own actions,
 * handled before the plugin is asked.
 *
 * @param context - The host and who pressed it.
 * @param request - What they pressed, and the page's fields.
 * @param now - The time now.
 * @returns The page as it now stands.
 */
const actOnHistory = async (
  context: SurfaceContext,
  request: SurfaceActRequest,
  now: Date = new Date(),
): Promise<Surface> => {
  const { valence, viewer } = context;

  try {
    if (request.action.id === 'save') {
      await valence.storage.set(`preferences:${viewer.profileId}`, {
        twoWay: request.fields['twoWay'] === true,
      });
    } else if (request.action.id === 'import') {
      await startHistoryJob(valence, 'import', viewer.profileId, null, now);
      await carryOnLater(valence, viewer.profileId, 0);
    } else if (request.action.id === 'continue') {
      await carryOnLater(valence, viewer.profileId, 0);
    }
  } catch (failure) {
    valence.log.warn('Could not start a Trakt import', {
      problem: failure instanceof Error ? failure.message : 'unknown',
    });

    return renderHistory(
      context,
      'The import could not be started just now. Try again in a moment.',
    );
  }

  return renderHistory(context);
};

export { actOnHistory };
