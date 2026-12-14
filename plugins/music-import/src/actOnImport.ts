import type { SurfaceContext } from '@ValenceSDK/host/PluginDefinition';
import type { SurfaceActRequest } from '@ValenceSDK/surface/SurfaceActRequestSchema';
import type { Surface } from '@ValenceSDK/surface/SurfaceSchema';
import { carryOnLater } from '@Shared/carryOnLater';
import { finishMusicImport } from './finishMusicImport';
import { IMPORTING } from './IMPORTING';
import { STOP_ASKED } from './STOP_ASKED';
import type { PlaylistLink } from './readPlaylistLink';
import { readMusicImportJob } from './readMusicImportJob';
import { readPlaylistLink } from './readPlaylistLink';
import { readSourcePlaylist } from './readSourcePlaylist';
import { renderImport } from './renderImport';
import { startMusicImport } from './startMusicImport';

/**
 * Queues the next step of somebody's import to run at once, saying so where it couldn't be queued.
 *
 * @param context - The host and whose import.
 * @returns Why it couldn't be queued, or nothing where it was.
 */
const carryOnSoon = async ({ valence, viewer }: SurfaceContext): Promise<string | null> => {
  try {
    await carryOnLater(valence, viewer.profileId, 0);

    return null;
  } catch (failure) {
    valence.log.warn('Could not queue a playlist import', {
      problem: failure instanceof Error ? failure.message : 'unknown',
    });

    return 'The import will carry on within 15 minutes.';
  }
};

/**
 * Does what somebody pressed on the import page, then shows it again, with a sentence where it
 * could not be done. An import is started here and carried on by a job in the background, a few
 * songs at a time; a new one waits for the one under way to finish.
 *
 * @param context - The host and who pressed it.
 * @param request - What they pressed, and the page's fields.
 * @param now - The time now.
 * @returns The page as it now stands.
 */
const actOnImport = async (
  context: SurfaceContext,
  request: SurfaceActRequest,
  now: Date = new Date(),
): Promise<Surface> => {
  const { valence, viewer } = context;

  if (request.action.id === 'continue') {
    return renderImport(context, await carryOnSoon(context));
  }

  if (request.action.id === 'stop') {
    if (IMPORTING.has(viewer.profileId)) {
      STOP_ASKED.add(viewer.profileId);

      return renderImport(context, 'Stopping once the songs being added now are in.');
    }

    const stopping = await readMusicImportJob(valence, viewer.profileId);

    if (stopping !== null && stopping.finishedAt === null) {
      await finishMusicImport(valence, viewer.profileId, stopping, now, 'stopped');
    }

    return renderImport(context);
  }

  const chosen = request.action.payload?.['playlist'];
  const link: PlaylistLink | null =
    request.action.id === 'import-spotify' && typeof chosen === 'string'
      ? { source: 'spotify', id: chosen }
      : request.action.id === 'import-link'
        ? readPlaylistLink(typeof request.fields['link'] === 'string' ? request.fields['link'] : '')
        : null;

  if (link === null) {
    return renderImport(
      context,
      request.action.id === 'import-link'
        ? 'That is not a Spotify or Apple Music playlist link.'
        : null,
    );
  }

  const starting = `start:${viewer.profileId}`;
  const running = await readMusicImportJob(valence, viewer.profileId);

  if (IMPORTING.has(starting) || (running !== null && running.finishedAt === null)) {
    return renderImport(
      context,
      running === null || running.finishedAt !== null
        ? 'A playlist is already being read. Start another once it has finished.'
        : `${running.name} is still importing. Start another once it has finished.`,
    );
  }

  IMPORTING.add(starting);

  try {
    const playlist = await readSourcePlaylist(valence, viewer.profileId, link);

    if (typeof playlist === 'string') {
      return renderImport(context, playlist);
    }

    await startMusicImport(
      valence,
      viewer.profileId,
      playlist,
      request.fields['shouldRequest'] !== false,
      now,
    );
  } catch (failure) {
    valence.log.warn('A playlist could not be read', {
      problem: failure instanceof Error ? failure.message : 'unknown',
    });

    return renderImport(
      context,
      'The playlist could not be read. It may be private, or the service may be busy.',
    );
  } finally {
    IMPORTING.delete(starting);
  }

  return renderImport(context, await carryOnSoon(context));
};

export { actOnImport };
