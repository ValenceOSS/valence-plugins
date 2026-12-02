import { uuidOf } from './uuidOf';

describe('uuidOf', () => {
  it('writes random bytes as a version 4 UUID', () => {
    expect(uuidOf('0123456789abcdef0123456789abcdef')).toBe('01234567-89ab-4def-8123-456789abcdef');
    expect(uuidOf('ffffffffffffffffffffffffffffffff')).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u,
    );
  });
});
