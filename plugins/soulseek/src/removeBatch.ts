import type { DownloadAsk } from '@ValenceSDK/downloadClients/DownloadAskSchema';
import type { ValenceHost } from '@ValenceSDK/host/ValenceHost';
import { askSlskd } from './askSlskd';
import { readBatch } from './readBatch';
import { readSettings } from './readSettings';

/**
 * Stops each file of a download that is still coming and takes them all off slskd's list. The
 * files already in the shared folder are Valence's to keep or delete.
 *
 * @param valence - The host.
 * @param ask - The download's id.
 */
const removeBatch = async (valence: ValenceHost, { id }: DownloadAsk): Promise<void> => {
  const settings = await readSettings(valence);
  const batch = settings === null ? null : await readBatch(valence, settings, id);

  if (settings === null || batch === null) {
    return;
  }

  for (const transfer of batch.transfers) {
    await askSlskd(
      valence,
      settings,
      `/transfers/downloads/${encodeURIComponent(batch.username)}/${transfer.id}?remove=true`,
      'DELETE',
    );
  }
};

export { removeBatch };
