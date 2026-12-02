import type { ValenceHost } from '@ValenceSDK/host/ValenceHost';
import { SEARCH_SECONDS } from './SEARCH_SECONDS';
import type { SlskdSettings } from './SlskdSettings';

/**
 * Reads where slskd is and how to search it, or nothing until an administrator has said where it
 * is and given a key.
 *
 * @param valence - The host.
 * @returns The settings, or null.
 */
const readSettings = async (valence: ValenceHost): Promise<SlskdSettings | null> => {
  const settings = await valence.settings.read();
  const address = typeof settings.slskdAddress === 'string' ? settings.slskdAddress.trim() : '';
  const apiKey = typeof settings.slskdApiKey === 'string' ? settings.slskdApiKey.trim() : '';

  if (address === '' || apiKey === '') {
    return null;
  }

  return {
    address: address.replace(/\/+$/u, ''),
    apiKey,
    searchSeconds:
      typeof settings.searchSeconds === 'number' ? settings.searchSeconds : SEARCH_SECONDS,
    freeSlotsOnly: settings.freeSlotsOnly === true,
  };
};

export { readSettings };
