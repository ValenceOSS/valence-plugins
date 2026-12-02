/**
 * The extension of a file as Soulseek names it, in lower case and without its dot, read from the
 * name where the answer left it out.
 *
 * @param filename - The file's whole path.
 * @param said - The extension the answer gave, if any.
 * @returns The extension, or nothing.
 */
const extensionOf = (filename: string, said: string | null | undefined): string => {
  const given = (said ?? '').replace(/^\./u, '').toLowerCase();

  if (given !== '') {
    return given;
  }

  const dot = filename.lastIndexOf('.');

  return dot === -1 ? '' : filename.slice(dot + 1).toLowerCase();
};

export { extensionOf };
