import type { z } from 'zod';
import type { StatusAnswerSchema } from '@ValenceSDK/downloadClients/StatusAnswerSchema';
import type { StatusAsk } from '@ValenceSDK/downloadClients/StatusAskSchema';
import type { ValenceHost } from '@ValenceSDK/host/ValenceHost';
import { readBatch } from './readBatch';
import { readSettings } from './readSettings';
import { stateOfBatch } from './stateOfBatch';

/**
 * How each download Valence asks about is going, leaving out any slskd no longer knows.
 *
 * @param valence - The host.
 * @param ask - The downloads' ids.
 * @returns How each is going.
 */
const statusOfBatches = async (
  valence: ValenceHost,
  { ids }: StatusAsk,
): Promise<z.input<typeof StatusAnswerSchema>> => {
  const settings = await readSettings(valence);

  if (settings === null) {
    return { items: [] };
  }

  const items: z.input<typeof StatusAnswerSchema>['items'] = [];

  for (const id of ids) {
    const batch = await readBatch(valence, settings, id);

    if (batch !== null) {
      items.push(stateOfBatch(batch));
    }
  }

  return { items };
};

export { statusOfBatches };
