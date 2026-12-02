import type { SlskdResponse } from './ResponsesSchema';

const LOSSLESS = new Set(['flac', 'alac', 'wav', 'aiff', 'wv', 'ape']);

/**
 * How a folder of songs sounds, as a release's name would say it, so Valence can judge it by its
 * name as it judges any release: `FLAC`, `FLAC 24bit`, `MP3 320`, `MP3 VBR` and so on, read from
 * the most common kind of file in it.
 *
 * @param files - The folder's songs.
 * @param extensions - Each song's extension, in the same order.
 * @returns The format, or nothing where there is nothing to say.
 */
const formatOf = (
  files: readonly SlskdResponse['files'][number][],
  extensions: readonly string[],
): string | null => {
  const counts = new Map<string, number>();

  for (const extension of extensions) {
    counts.set(extension, (counts.get(extension) ?? 0) + 1);
  }

  const [common] = [...counts.entries()].toSorted((left, right) => right[1] - left[1])[0] ?? [];

  if (common === undefined) {
    return null;
  }

  const ofIt = files.filter((_file, at) => extensions[at] === common);

  if (LOSSLESS.has(common)) {
    return ofIt.some((file) => (file.bitDepth ?? 0) >= 24)
      ? `${common.toUpperCase()} 24bit`
      : common.toUpperCase();
  }

  if (ofIt.some((file) => file.isVariableBitRate === true)) {
    return `${common.toUpperCase()} VBR`;
  }

  const rates = ofIt.flatMap((file) => (typeof file.bitRate === 'number' ? [file.bitRate] : []));

  return rates.length === 0
    ? common.toUpperCase()
    : `${common.toUpperCase()} ${Math.min(...rates).toString()}`;
};

export { formatOf };
