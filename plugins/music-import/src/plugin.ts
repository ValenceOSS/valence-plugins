import { definePlugin } from '@ValenceSDK/host/definePlugin';
import { CARRY_ON } from '@Shared/CARRY_ON';
import { accountKeyFor } from './accountKeyFor';
import { actOnImport } from './actOnImport';
import { carryOnImport } from './carryOnImport';
import { continueEveryone } from './continueEveryone';
import { rememberAccount } from './rememberAccount';
import { renderImport } from './renderImport';

definePlugin({
  pages: {
    import: {
      render: (context) => renderImport(context),
      act: (context, request) => actOnImport(context, request),
    },
  },
  jobs: {
    [CARRY_ON]: (context) => carryOnImport(context),
  },
  schedules: {
    continue: async ({ valence }) => {
      await continueEveryone(valence);
    },
  },
  onAccountConnected: async ({ valence }, { profileId }) => {
    await valence.storage.delete(accountKeyFor(profileId));
    await rememberAccount(valence, profileId).catch((failure: unknown) => {
      valence.log.warn('Could not remember a connected Spotify account', {
        profile: profileId,
        problem: failure instanceof Error ? failure.message : 'unknown',
      });
    });
  },
});
