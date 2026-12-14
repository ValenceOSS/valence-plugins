import { adminNotice } from '@Shared/adminNotice';
import { connectedRow } from '@Shared/connectedRow';
import { IMPORT_REDRAW_SECONDS } from '@Shared/IMPORT_REDRAW_SECONDS';
import { importUnderWay } from '@Shared/importUnderWay';
import { shownAs } from '@Shared/shownAs';
import type { SurfaceContext } from '@ValenceSDK/host/PluginDefinition';
import type { SurfaceBlock } from '@ValenceSDK/surface/SurfaceBlockSchema';
import type { Surface } from '@ValenceSDK/surface/SurfaceSchema';
import { accountKeyFor } from './accountKeyFor';
import type { HistoryJob } from './HistoryJob';
import { readHistoryJob } from './readHistoryJob';
import { rememberAccount } from './rememberAccount';
import { readPreferences } from './readPreferences';

const MOST_UNMATCHED_SHOWN = 25;

/**
 * How an import stands: how far it has got as it carries on by itself, or how it went, with the
 * films and shows the library does not have.
 *
 * @param job - The import.
 * @returns The blocks that show it.
 */
const importBlocks = (job: HistoryJob): SurfaceBlock[] => {
  if (job.finishedAt === null) {
    return importUnderWay(
      job.pages === null
        ? 'Importing'
        : `Importing: page ${Math.min(job.page, job.pages).toString()} of ${job.pages.toString()}`,
      job.pages === null || job.pages === 0 ? 0 : (job.page - 1) / job.pages,
    );
  }

  return [
    {
      type: 'notice',
      tone: 'success',
      title: 'Imported',
      text: `Found ${job.matched.toString()} of ${job.plays.toString()} plays in your library and marked ${job.marked.toString()} watched.`,
    },
    ...(job.unmatched.length === 0
      ? []
      : [
          {
            type: 'list' as const,
            title: 'Not in your library',
            rows: job.unmatched
              .slice(0, MOST_UNMATCHED_SHOWN)
              .map((title) => ({ type: 'row' as const, label: shownAs(title, 120) })),
          },
        ]),
  ];
};

/**
 * The page somebody connects Trakt from: their account, whether what they finish is sent to
 * Trakt, which saves as soon as it is switched, and how their import is going or went. While an
 * import is under way the page asks to be drawn again every few seconds, so its bar moves.
 *
 * @param context - The host and who is looking.
 * @param problem - Why the last thing they asked for could not be done, if it could not.
 * @returns The page.
 */
const renderHistory = async (
  { valence, viewer }: SurfaceContext,
  problem: string | null = null,
): Promise<Surface> => {
  const settings = await valence.settings.read();
  const connection = await valence.accounts.connection(viewer.profileId, 'trakt');
  const preferences = await readPreferences(valence, viewer.profileId);
  const job = await readHistoryJob(valence, 'import', viewer.profileId);
  const isImporting = job !== null && job.finishedAt === null;
  const account =
    (await valence.storage.get(accountKeyFor(viewer.profileId))) ??
    (connection === null || isImporting
      ? null
      : await rememberAccount(valence, viewer.profileId).catch(() => null));
  const isReady = typeof settings['traktClientId'] === 'string' && settings['traktClientId'] !== '';

  const accountBlock: SurfaceBlock =
    connection !== null
      ? connectedRow('Trakt', typeof account === 'string' ? account : null, {
          id: 'valence.accounts.disconnect',
          payload: { provider: 'trakt' },
          confirm: 'Disconnect Trakt? Your history in Valence stays as it is.',
        })
      : isReady
        ? {
            type: 'button',
            label: 'Connect Trakt',
            action: { id: 'valence.accounts.connect', payload: { provider: 'trakt' } },
            icon: 'link',
          }
        : adminNotice("Trakt's client id", 'Trakt');

  return {
    ...(isImporting && connection !== null ? { redrawAfterSeconds: IMPORT_REDRAW_SECONDS } : {}),
    blocks: [
      ...(problem === null
        ? []
        : [{ type: 'notice' as const, tone: 'danger' as const, text: problem }]),
      {
        type: 'text',
        text: 'Connect Trakt to mark what you have watched there as watched here, and to add what you finish here to your Trakt history.',
        tone: 'muted',
      },
      { type: 'section', title: 'Your account', children: [accountBlock] },
      {
        type: 'section',
        title: 'Keeping up to date',
        children: [
          {
            type: 'toggle',
            field: 'twoWay',
            label: 'Send what I finish to Trakt',
            value: preferences.twoWay,
            action: { id: 'save' },
          },
        ],
      },
      ...(connection === null
        ? []
        : [
            {
              type: 'section' as const,
              title: 'Import',
              children: [
                {
                  type: 'text' as const,
                  text: 'Plays added on Trakt are checked for once a day. Importing again also finds plays added on Trakt with an earlier date.',
                  tone: 'muted' as const,
                },
                ...(job === null || job.finishedAt !== null
                  ? [
                      {
                        type: 'button' as const,
                        label: job === null ? 'Import my history' : 'Import again',
                        action: { id: 'import' },
                        tone: 'primary' as const,
                        icon: 'download' as const,
                      },
                    ]
                  : []),
                ...(job === null ? [] : importBlocks(job)),
              ],
            },
          ]),
    ],
  };
};

export { renderHistory };
