import type { ValenceHost } from '@ValenceSDK/host/ValenceHost';
import { readJsonAs } from '@Shared/readJsonAs';
import { askSlskd } from './askSlskd';
import type { Batch } from './BatchSchema';
import { BatchSchema } from './BatchSchema';
import type { SlskdSettings } from './SlskdSettings';

/**
 * Reads one batch of downloads from slskd, or nothing where slskd no longer knows it.
 *
 * @param valence - The host.
 * @param settings - Where slskd is, and its key.
 * @param id - The batch's id.
 * @returns The batch, or null.
 */
const readBatch = async (
  valence: ValenceHost,
  settings: SlskdSettings,
  id: string,
): Promise<Batch | null> => {
  const answered = await askSlskd(valence, settings, `/transfers/downloads/batches/${id}`);

  return answered.status === 404 || answered.status === 400
    ? null
    : readJsonAs(answered, BatchSchema, 'slskd');
};

export { readBatch };
