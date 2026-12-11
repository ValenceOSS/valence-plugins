import { searchTextOf } from './searchTextOf';

describe('searchTextOf', () => {
  it('searches for the artist and album where it has them, and its words otherwise', () => {
    expect(
      searchTextOf({
        mode: 'music',
        query: 'x',
        artist: 'Björk',
        album: ' Homogenic ',
        track: null,
      }),
    ).toBe('Björk Homogenic');
    expect(
      searchTextOf({
        mode: 'book',
        query: '  Dune   Messiah ',
        artist: null,
        album: null,
        track: null,
      }),
    ).toBe('Dune Messiah');
  });

  it('searches for the artist and the song where one song is wanted on its own', () => {
    expect(
      searchTextOf({
        mode: 'music',
        query: '',
        artist: 'Björk',
        album: 'Homogenic',
        track: 'Jóga',
      }),
    ).toBe('Björk Jóga');
  });
});
