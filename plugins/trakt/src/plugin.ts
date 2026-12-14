import { definePlugin } from '@ValenceSDK/host/definePlugin';
import { CARRY_ON } from '@Shared/CARRY_ON';
import { carryOnLater } from '@Shared/carryOnLater';
import { accountKeyFor } from './accountKeyFor';
import { actOnHistory } from './actOnHistory';
import { carryOnHistory } from './carryOnHistory';
import { forgetProfile } from './forgetProfile';
import { pushWatch } from './pushWatch';
import { rememberAccount } from './rememberAccount';
import { renderHistory } from './renderHistory';
import { startHistoryJob } from './startHistoryJob';
import { syncEveryone } from './syncEveryone';

definePlugin({
  pages: {
    history: {
      render: (context) => renderHistory(context),
      act: (context, request) => actOnHistory(context, request),
    },
  },
  jobs: {
    [CARRY_ON]: (context) => carryOnHistory(context),
  },
  schedules: {
    sync: async ({ valence }) => {
      await syncEveryone(valence);
    },
  },
  events: async (event, { valence }) => {
    if (event.topic === 'profile.removed' && event.profileId !== null) {
      await forgetProfile(valence, event.profileId);
    } else {
      await pushWatch(valence, event);
    }
  },
  onAccountConnected: async ({ valence }, { profileId }) => {
    const now = new Date();

    await startHistoryJob(valence, 'import', profileId, null, now);
    await valence.storage.delete(accountKeyFor(profileId));
    await rememberAccount(valence, profileId).catch((failure: unknown) => {
      valence.log.warn('Could not remember a connected Trakt account', {
        profile: profileId,
        problem: failure instanceof Error ? failure.message : 'unknown',
      });
    });
    await carryOnLater(valence, profileId, 0);
  },
});
