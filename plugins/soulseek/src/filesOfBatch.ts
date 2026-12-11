import type { DownloadAsk } from '@ValenceSDK/downloadClients/DownloadAskSchema';
import type { FilesAnswer } from '@ValenceSDK/downloadClients/FilesAnswerSchema';
import type { ValenceHost } from '@ValenceSDK/host/ValenceHost';
import { folderOf } from './folderOf';
import { readBatch } from './readBatch';
import { readSettings } from './readSettings';

/**
 * Where a download's files are, in the folder slskd and Valence share, whether or not they have all
 * arrived, so a download taken away part-fetched can have what came deleted with it.
 *
 * @param valence - The host.
 * @param ask - The download's id.
 * @returns Its folder, or that slskd does not know it.
 */
const filesOfBatch = async (valence: ValenceHost, { id }: DownloadAsk): Promise<FilesAnswer> => {
  const settings = await readSettings(valence);
  const batch = settings === null ? null : await readBatch(valence, settings, id);

  return batch === null
    ? { refused: { reason: 'notReady', message: null } }
    : { folder: folderOf(id) };
};

export { filesOfBatch };
