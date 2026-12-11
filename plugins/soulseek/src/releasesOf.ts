import type { SearchAsk } from '@ValenceSDK/downloadClients/SearchAskSchema';
import { MOST_FOUND } from '@ValenceSDK/downloadClients/SearchAnswerSchema';
import { albumFolderOf } from './albumFolderOf';
import { AUDIO_EXTENSIONS } from './AUDIO_EXTENSIONS';
import { BOOK_EXTENSIONS } from './BOOK_EXTENSIONS';
import { extensionOf } from './extensionOf';
import { formatOf } from './formatOf';
import { isCoverFile } from './isCoverFile';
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

type SharedFile = SlskdResponse['files'][number];

type Picked = {
  folder: string;
  files: SharedFile[];
  cover: SharedFile | null;
  own: string | null;
};

const MOST_REF_CHARACTERS = 2000;

/**
 * Names a shared file for itself, without its folder or its extension.
 *
 * @param file - The file.
 * @returns Such as `Dune` for `Books\\Dune\\Dune.epub`.
 */
const ownNameOf = (file: SharedFile): string =>
  file.filename
    .slice(Math.max(file.filename.lastIndexOf('\\'), file.filename.lastIndexOf('/')) + 1)
    .replace(/\.[^.]*$/u, '');

/**
 * Whether a book file is an audiobook, which may come in several parts that belong together.
 *
 * @param file - The file.
 * @returns True for an `.m4b`.
 */
const isAudiobookFile = (file: SharedFile): boolean =>
  extensionOf(file.filename, file.extension) === 'm4b';

/**
 * Turns what people answered a search with into releases, one for each folder of the kind of
 * file asked for that each person shares: songs for music, books for a book, either for a search
 * by hand. An album's discs, each in a folder of its own such as `CD1`, are one release. A folder
 * is named for itself and the folder it is in, as `Artist - Album`, with how its songs sound after
 * it, and carries everything needed to fetch it again in its reference, its cover picture with
 * its songs where it has one. Folders
 * from somebody with a free slot come first, then those from the shortest queues and the fastest
 * uploaders; where anybody with a free slot has what is wanted, nobody whose uploads are all busy is
 * offered at all, since Valence picks among what it is handed by how it sounds and would otherwise
 * wait in a long queue for a slightly better copy, as a person searching would not. Files somebody
 * keeps locked are left out, and so is anybody with no free slot where the administrator asked for
 * that. Where one song is wanted on its own, each file named for it is a
 * release by itself instead, named for its folder and then for itself. Each book is a release of
 * its own too, named for itself alone, since a book's file is nearly always named for its author and
 * title while the folders it sits in rarely are, and an audiobook's parts in one folder stay
 * together.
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

  const offered = responses
    .filter((response) => !freeSlotsOnly || response.hasFreeUploadSlot)
    .toSorted(
      (left, right) =>
        Number(right.hasFreeUploadSlot) - Number(left.hasFreeUploadSlot) ||
        left.queueLength - right.queueLength ||
        right.uploadSpeed - left.uploadSpeed,
    )
    .map((response) => {
      const folders = new Map<string, { files: SharedFile[]; covers: SharedFile[] }>();

      for (const file of response.files) {
        const isWanted = wanted(extensionOf(file.filename, file.extension));

        if (
          file.isLocked === true ||
          (!isWanted && (mode === 'book' || !isCoverFile(file.filename)))
        ) {
          continue;
        }

        const cut = Math.max(file.filename.lastIndexOf('\\'), file.filename.lastIndexOf('/'));
        const own = file.filename.slice(0, cut + 1);
        const folder = mode === 'book' ? own : albumFolderOf(own);
        const held = folders.get(folder) ?? { files: [], covers: [] };

        folders.set(
          folder,
          isWanted
            ? { ...held, files: [...held.files, file] }
            : { ...held, covers: [...held.covers, file] },
        );
      }

      const sets = [...folders.entries()].flatMap(([folder, { files, covers }]): Picked[] => {
        const [cover = null] = covers.toSorted(
          (left, right) => left.filename.length - right.filename.length,
        );

        if (mode === 'book') {
          const listened = files.filter((file) => isAudiobookFile(file));

          return [
            ...(listened.length === 0 ? [] : [{ folder, files: listened, cover, own: null }]),
            ...files
              .filter((file) => !isAudiobookFile(file))
              .map((file) => ({ folder, files: [file], cover, own: ownNameOf(file) })),
          ];
        }

        return song === null
          ? files.length === 0
            ? []
            : [{ folder, files, cover, own: null }]
          : files.flatMap((file): Picked[] => {
              const own = ownNameOf(file);

              return wordsOf(own).includes(song) ? [{ folder, files: [file], cover, own }] : [];
            });
      });

      const releases = sets.flatMap(({ folder, files, cover, own }): Found[] => {
        const parts = folder.split(/[\\/]/u).filter((part) => part !== '');
        const named = parts.length > 0 ? parts.slice(-2).join(' - ') : response.username;
        const name = own === null ? named : mode === 'book' ? own : `${named} - ${own}`;
        const format =
          mode === 'book'
            ? files.length === 1
              ? extensionOf(files[0]?.filename ?? '', files[0]?.extension).toUpperCase()
              : null
            : formatOf(
                files,
                files.map((file) => extensionOf(file.filename, file.extension)),
              );
        const found: FoundRef = {
          u: response.username,
          d: folder,
          f: [...files, ...(cover === null ? [] : [cover])].map((file) => [
            file.filename.slice(folder.length),
            file.size,
          ]),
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

      return { isFree: response.hasFreeUploadSlot, releases };
    });
  const isAnyFree = offered.some(({ isFree, releases }) => isFree && releases.length > 0);

  return offered
    .filter(({ isFree }) => isFree || !isAnyFree)
    .flatMap(({ releases }) => releases)
    .slice(0, MOST_FOUND);
};

export { releasesOf };
