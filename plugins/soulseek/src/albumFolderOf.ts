const DISC_FOLDER =
  /^[([]?\s*(?:cd|disc|disk|lp)\s*[-_.#]?\s*(?:\d{1,2}|one|two|three|four|five|six)(?:\s*of\s*\d+)?\s*[)\]]?(?:\s*[-:]\s*.*)?$/iu;

/**
 * The folder a shared file's album is in: its own, or, where its own is one disc of the album,
 * named `CD1` or `Disc 2`, the one above it, so the album's discs are fetched together.
 *
 * @param folder - The folder the file is in, ending in its separator, as `Music\Album\CD1\`.
 * @returns The album's folder, ending in its separator.
 */
const albumFolderOf = (folder: string): string => {
  const trimmed = folder.replace(/[\\/]$/u, '');
  const cut = Math.max(trimmed.lastIndexOf('\\'), trimmed.lastIndexOf('/'));

  return cut > 0 && DISC_FOLDER.test(trimmed.slice(cut + 1).trim())
    ? folder.slice(0, cut + 1)
    : folder;
};

export { albumFolderOf };
