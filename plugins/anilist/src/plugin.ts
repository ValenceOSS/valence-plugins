import { definePlugin } from '@ValenceSDK/host/definePlugin';
import { CARRY_ON } from '@Shared/CARRY_ON';
import { accountKeyFor } from './accountKeyFor';
import { actOnTracking } from './actOnTracking';
import { carryOnTracking } from './carryOnTracking';
import { forgetProfile } from './forgetProfile';
import { pushProgress } from './pushProgress';
import { rememberAccount } from './rememberAccount';
import { renderSeriesPanel } from './renderSeriesPanel';
import { renderTracking } from './renderTracking';
import { syncEveryone } from './syncEveryone';

definePlugin({
  pages: {
    tracking: {
      render: renderTracking,
      act: (context, request) => actOnTracking(context, request),
    },
  },
  panels: {
    anime: { render: renderSeriesPanel },
  },
  jobs: {
    [CARRY_ON]: (context) => carryOnTracking(context),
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
      await pushProgress(valence, event);
    }
  },
  onAccountConnected: async ({ valence }, { profileId, provider }) => {
    if (provider === 'anilist' || provider === 'mal') {
      await valence.storage.delete(accountKeyFor(profileId, provider));
      await rememberAccount(valence, profileId, provider).catch((failure: unknown) => {
        valence.log.warn('Could not remember a connected list’s account', {
          profile: profileId,
          provider,
          problem: failure instanceof Error ? failure.message : 'unknown',
        });
      });
    }

    await valence.notifications.send(profileId, {
      title: 'Anime list connected',
      body: 'Import your list from the Anime tracking page whenever you are ready.',
    });
  },
});
