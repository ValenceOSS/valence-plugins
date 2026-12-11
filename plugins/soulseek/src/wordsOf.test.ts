import { wordsOf } from './wordsOf';

describe('wordsOf', () => {
  it('makes a name plain words, without accents or marks between them', () => {
    expect(wordsOf('02 Jóga.flac')).toBe(' 02 joga flac ');
    expect(wordsOf('All Is Full of Love (Remix)')).toBe(' all is full of love remix ');
  });
});
