import type { SearchAsk } from '@ValenceSDK/downloadClients/SearchAskSchema';
import { MOST_FOUND } from '@ValenceSDK/downloadClients/SearchAnswerSchema';
import { AUDIO_EXTENSIONS } from './AUDIO_EXTENSIONS';
import { BOOK_EXTENSIONS } from './BOOK_EXTENSIONS';
import { extensionOf } from './extensionOf';
import { formatOf } from './formatOf';
import { wordsOf } from './wordsOf';
import type { FoundRef } from './FoundRefSchema';
import type { SlskdResponse } from './ResponsesSchema';

type Found = {
  ref: string;
  title: string;
  sizeBytes: number;
  files: number;
  sources: number;
};

type Picked = {
  folder: string;
  files: SlskdResponse['files'][number][];
  own: string | null;
};

const MOST_REF_CHARACTERS = 2000;

/**
 * Turns what people answered a search with into releases, one for each folder of the kind of
 * file asked for that each person shares: songs for music, books for a book, either for a search
 * by hand. A folder is named for itself and the folder it is in, as `Artist - Album`, with how its
 * songs sound after it, and carries everything needed to fetch it again in its reference. Folders
 * from somebody with a free slot come first, then those from the shortest queues and the fastest
 * uploaders. Files somebody keeps locked are left out, and so is anybody with no free slot where
 * the administrator asked for that. Where one song is wanted on its own, each file named for it is a
 * release by itself instead, named for its folder and then for itself.
 *
 * @param responses - What people answered.
 * @param mode - What was being looked for.
 * @param freeSlotsOnly - Whether to leave out people whose uploads are all busy.
 * @param track - The one song wanted on its own, where only a song is.
 * @returns At most as many releases as a search may hand back.
 */
const releasesOf = (
  responses: readonly SlskdResponse[],
  mode: SearchAsk['mode'],
  freeSlotsOnly: boolean,
  track: string | null = null,
): Found[] => {
  const song = track === null ? null : wordsOf(track);
  const wanted = (extension: string): boolean =>
    (mode !== 'book' && AUDIO_EXTENSIONS.has(extension)) ||
    (mode !== 'music' && BOOK_EXTENSIONS.has(extension));

  return responses
    .filter((response) => !freeSlotsOnly || response.hasFreeUploadSlot)
    .toSorted(
      (left, right) =>
        Number(right.hasFreeUploadSlot) - Number(left.hasFreeUploadSlot) ||
        left.queueLength - right.queueLength ||
        right.uploadSpeed - left.uploadSpeed,
    )
    .flatMap((response) => {
      const folders = new Map<string, SlskdResponse['files'][number][]>();

      for (const file of response.files) {
        if (file.isLocked === true || !wanted(extensionOf(file.filename, file.extension))) {
          continue;
        }

        const cut = Math.max(file.filename.lastIndexOf('\\'), file.filename.lastIndexOf('/'));
        const folder = file.filename.slice(0, cut + 1);

        folders.set(folder, [...(folders.get(folder) ?? []), file]);
      }

      const sets = [...folders.entries()].flatMap(([folder, files]): Picked[] =>
        song === null
          ? [{ folder, files, own: null }]
          : files.flatMap((file): Picked[] => {
              const own = file.filename.slice(folder.length).replace(/\.[^.]*$/u, '');

              return wordsOf(own).includes(song) ? [{ folder, files: [file], own }] : [];
            }),
      );

      return sets.flatMap(({ folder, files, own }): Found[] => {
        const parts = folder.split(/[\\/]/u).filter((part) => part !== '');
        const named = parts.length > 0 ? parts.slice(-2).join(' - ') : response.username;
        const name = own === null ? named : `${named} - ${own}`;
        const format =
          mode === 'book'
            ? null
            : formatOf(
                files,
                files.map((file) => extensionOf(file.filename, file.extension)),
              );
        const found: FoundRef = {
          u: response.username,
          d: folder,
          f: files.map((file) => [file.filename.slice(folder.length), file.size]),
        };
        const ref = JSON.stringify(found);

        return ref.length > MOST_REF_CHARACTERS
          ? []
          : [
              {
                ref,
                title: format === null ? name : `${name} [${format}]`,
                sizeBytes: files.reduce((total, file) => total + file.size, 0),
                files: files.length,
                sources: 1,
              },
            ];
      });
    })
    .slice(0, MOST_FOUND);
};

export { releasesOf };
