import type { ValenceHost } from '@ValenceSDK/host/ValenceHost';
import type { SlskdSettings } from './SlskdSettings';

/**
 * Calls slskd's API with its key, sending JSON where there is something to send.
 *
 * @param valence - The host.
 * @param settings - Where slskd is, and its key.
 * @param path - The path under `/api/v0`, such as `/searches`.
 * @param method - How to ask.
 * @param body - What to send, where anything is sent.
 * @returns The answer, as `valence.http.fetch` gives it.
 */
const askSlskd = (
  valence: ValenceHost,
  settings: SlskdSettings,
  path: string,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' = 'GET',
  body?: object,
) =>
  valence.http.fetch(`${settings.address}/api/v0${path}`, {
    method,
    headers: {
      'x-api-key': settings.apiKey,
      accept: 'application/json',
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

export { askSlskd };
