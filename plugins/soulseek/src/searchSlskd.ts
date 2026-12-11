import type { SearchAnswer } from '@ValenceSDK/downloadClients/SearchAnswerSchema';
import type { SearchAsk } from '@ValenceSDK/downloadClients/SearchAskSchema';
import type { ValenceHost } from '@ValenceSDK/host/ValenceHost';
import { readJsonAs } from '@Shared/readJsonAs';
import { askSlskd } from './askSlskd';
import { MOST_WAIT_MS } from './MOST_WAIT_MS';
import { readSettings } from './readSettings';
import { releasesOf } from './releasesOf';
import { ResponsesSchema } from './ResponsesSchema';
import { SearchSchema } from './SearchSchema';
import { searchTextOf } from './searchTextOf';

const LOOKS_EVERY_MS = 1000;

const MOST_LOOKS_FOR_ANSWERS = 5;

const SLSKD = 'slskd';

/**
 * Searches Soulseek through slskd for what Valence is looking for: starts a search, looks in on
 * it every second until slskd says it is done or the plugin's time is nearly up, stopping it then,
 * reads what people answered, looking again for a few seconds where slskd counted answers it has
 * not yet put in its list, as it does just after a search is stopped, and throws the search away. A
 * search slskd will not start, because
 * another is still running, comes back as having reached a limit, and anything else that goes
 * wrong as slskd being out of reach.
 *
 * @param valence - The host.
 * @param ask - What Valence is looking for.
 * @returns The folders found, or why nothing could be searched.
 */
const searchSlskd = async (valence: ValenceHost, ask: SearchAsk): Promise<SearchAnswer> => {
  const settings = await readSettings(valence);

  if (settings === null) {
    return { refused: { reason: 'notSetUp', message: null } };
  }

  const searchText = searchTextOf(ask);

  if (searchText === '') {
    return { releases: [] };
  }

  try {
    const started = await askSlskd(valence, settings, '/searches', 'POST', {
      searchText,
      searchTimeout: settings.searchSeconds * 1000,
      responseLimit: 100,
      fileLimit: 10_000,
      filterResponses: true,
    });

    if (started.status === 429) {
      return { refused: { reason: 'limitReached', message: null } };
    }

    let search = readJsonAs(started, SearchSchema, SLSKD);
    const patience = Math.min(settings.searchSeconds * 1000 + 3000, MOST_WAIT_MS);

    for (let waited = 0; !search.isComplete && waited < patience; waited += LOOKS_EVERY_MS) {
      await valence.time.wait(LOOKS_EVERY_MS);
      search = readJsonAs(
        await askSlskd(valence, settings, `/searches/${search.id}`),
        SearchSchema,
        SLSKD,
      );
    }

    if (!search.isComplete) {
      await askSlskd(valence, settings, `/searches/${search.id}`, 'PUT');
    }

    const readAnswers = async () =>
      readJsonAs(
        await askSlskd(valence, settings, `/searches/${search.id}/responses`),
        ResponsesSchema,
        SLSKD,
      );
    let responses = await readAnswers();

    for (
      let looks = 0;
      responses.length === 0 && search.responseCount > 0 && looks < MOST_LOOKS_FOR_ANSWERS;
      looks += 1
    ) {
      await valence.time.wait(LOOKS_EVERY_MS);
      responses = await readAnswers();
    }

    await askSlskd(valence, settings, `/searches/${search.id}`, 'DELETE');

    return {
      releases: releasesOf(responses, ask.mode, settings.freeSlotsOnly, ask.track),
    };
  } catch (failure) {
    valence.log.warn('Could not search slskd', {
      problem: failure instanceof Error ? failure.message : 'unknown',
    });

    return { refused: { reason: 'unavailable', message: null } };
  }
};

export { searchSlskd };
