import { searchTextOf } from './searchTextOf';

describe('searchTextOf', () => {
  it('searches for the artist and album where it has them, and its words otherwise', () => {
    expect(searchTextOf({ mode: 'music', query: 'x', artist: 'Björk', album: ' Homogenic ' })).toBe(
      'Björk Homogenic',
    );
    expect(
      searchTextOf({ mode: 'book', query: '  Dune   Messiah ', artist: null, album: null }),
    ).toBe('Dune Messiah');
  });
});
