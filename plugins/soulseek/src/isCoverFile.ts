const COVER = /^(?:cover|folder|front|album)\.(?:jpe?g|png)$/iu;

/**
 * Whether a shared file is an album's cover picture, named as most people name one.
 *
 * @param filename - The file's whole path, as the person sharing it gives it.
 * @returns Whether it is a cover.
 */
const isCoverFile = (filename: string): boolean =>
  COVER.test(filename.slice(Math.max(filename.lastIndexOf('\\'), filename.lastIndexOf('/')) + 1));

export { isCoverFile };
