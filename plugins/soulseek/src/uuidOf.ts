/**
 * Writes 16 random bytes as a version 4 UUID, which is how slskd names a batch of downloads.
 *
 * @param hex - The bytes, as 32 hex digits.
 * @returns The UUID.
 */
const uuidOf = (hex: string): string => {
  const variant = ((parseInt(hex.slice(16, 17), 16) & 0x3) | 0x8).toString(16);

  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `4${hex.slice(13, 16)}`,
    `${variant}${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join('-');
};

export { uuidOf };
