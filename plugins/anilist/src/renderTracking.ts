import type { SurfaceContext } from '@ValenceSDK/host/PluginDefinition';
import type { Surface } from '@ValenceSDK/surface/SurfaceSchema';
import type { SurfaceBlock } from '@ValenceSDK/surface/SurfaceBlockSchema';
import { adminNotice } from '@Shared/adminNotice';
import { connectedRow } from '@Shared/connectedRow';
import { IMPORT_REDRAW_SECONDS } from '@Shared/IMPORT_REDRAW_SECONDS';
import { importUnderWay } from '@Shared/importUnderWay';
import { shownAs } from '@Shared/shownAs';
import { accountKeyFor } from './accountKeyFor';
import { connectedLists } from './connectedLists';
import { PROVIDERS } from './PROVIDERS';
import { readImportJob } from './readImportJob';
import { readPreferences } from './readPreferences';
import { rememberAccount } from './rememberAccount';

const MOST_UNMATCHED_SHOWN = 25;

/**
 * The page somebody manages their anime lists from: which lists are connected and as whom, whether
 * progress is passed back, which saves as soon as it is switched, and how their import is going or
 * went, with the shows that could not be found. While an import is under way the page asks to be
 * drawn again every few seconds, so its bar moves as the import carries on in the background.
 *
 * @param context - The host and who is looking.
 * @returns The page.
 */
const renderTracking = async ({ valence, viewer }: SurfaceContext): Promise<Surface> => {
  const settings = await valence.settings.read();
  const connected = await connectedLists(valence, viewer.profileId);
  const preferences = await readPreferences(valence, viewer.profileId);
  const job = await readImportJob(valence, viewer.profileId);
  const isImporting = job !== null && job.finishedAt === null;

  const lists: SurfaceBlock[] = await Promise.all(
    PROVIDERS.map(async (provider): Promise<SurfaceBlock> => {
      const connection = connected.find((each) => each.provider === provider.id);
      const isReady =
        typeof settings[provider.clientIdSetting] === 'string' &&
        settings[provider.clientIdSetting] !== '';

      if (connection !== undefined) {
        const kept = await valence.storage.get(accountKeyFor(viewer.profileId, provider.id));
        const account =
          connection.account ??
          (typeof kept === 'string'
            ? kept
            : isImporting
              ? null
              : await rememberAccount(valence, viewer.profileId, provider.id).catch(() => null));

        return connectedRow(provider.name, account, {
          id: 'valence.accounts.disconnect',
          payload: { provider: provider.id },
          confirm: `Disconnect ${provider.name}?`,
        });
      }

      return isReady
        ? {
            type: 'button',
            label: `Connect ${provider.name}`,
            action: { id: 'valence.accounts.connect', payload: { provider: provider.id } },
            icon: 'link',
          }
        : adminNotice(`${provider.name}'s client id`, provider.name);
    }),
  );

  const progress: SurfaceBlock[] =
    job === null
      ? []
      : job.finishedAt === null
        ? importUnderWay(
            `Importing: ${job.next.toString()} of ${job.entries.length.toString()} shows`,
            job.entries.length === 0 ? 1 : job.next / job.entries.length,
          )
        : [
            {
              type: 'notice',
              tone: 'success',
              title: 'Imported',
              text: `Matched ${job.matched.toString()} of ${job.entries.length.toString()} shows and marked ${job.marked.toString()} episodes watched.`,
            },
            ...(job.unmatched.length === 0
              ? []
              : [
                  {
                    type: 'list' as const,
                    title: 'Not found in your library',
                    rows: job.unmatched
                      .slice(0, MOST_UNMATCHED_SHOWN)
                      .map((title) => ({ type: 'row' as const, label: shownAs(title, 120) })),
                  },
                ]),
          ];

  return {
    ...(isImporting && connected.length > 0 ? { redrawAfterSeconds: IMPORT_REDRAW_SECONDS } : {}),
    blocks: [
      {
        type: 'text',
        text: 'Connect AniList or MyAnimeList to mark what you have already watched, and to keep your list up to date as you watch here.',
        tone: 'muted',
      },
      { type: 'section', title: 'Your lists', children: lists },
      {
        type: 'section',
        title: 'Keeping up to date',
        children: [
          {
            type: 'toggle',
            field: 'twoWay',
            label: 'Update my lists when I finish an episode',
            value: preferences.twoWay,
            action: { id: 'save' },
          },
        ],
      },
      ...(connected.length === 0
        ? []
        : [
            {
              type: 'section' as const,
              title: 'Import',
              children: [
                ...(job === null || job.finishedAt !== null
                  ? [
                      {
                        type: 'button' as const,
                        label: 'Import my lists',
                        action: { id: 'import' },
                        tone: 'primary' as const,
                        icon: 'download' as const,
                      },
                    ]
                  : []),
                ...progress,
              ],
            },
          ]),
    ],
  };
};

export { renderTracking };
