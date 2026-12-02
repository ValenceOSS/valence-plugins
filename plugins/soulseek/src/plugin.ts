import { definePlugin } from '@ValenceSDK/host/definePlugin';
import { addRelease } from './addRelease';
import { filesOfBatch } from './filesOfBatch';
import { removeBatch } from './removeBatch';
import { searchSlskd } from './searchSlskd';
import { statusOfBatches } from './statusOfBatches';
import { testSlskd } from './testSlskd';

definePlugin({
  downloadClients: {
    slskd: {
      test: ({ valence }) => testSlskd(valence),
      search: ({ valence }, ask) => searchSlskd(valence, ask),
      add: ({ valence }, release) => addRelease(valence, release),
      status: ({ valence }, ask) => statusOfBatches(valence, ask),
      files: ({ valence }, ask) => filesOfBatch(valence, ask),
      remove: ({ valence }, ask) => removeBatch(valence, ask),
    },
  },
});
