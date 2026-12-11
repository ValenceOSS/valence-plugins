/**
 * A name as plain words to compare by: without accents, in lower case, and with every run of
 * anything but letters and digits made one space, padded with one at each end.
 *
 * @param name - The name.
 * @returns Its words.
 */
const wordsOf = (name: string): string =>
  ` ${name
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()} `;

export { wordsOf };
