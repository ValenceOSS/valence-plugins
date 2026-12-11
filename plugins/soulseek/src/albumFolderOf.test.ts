import { albumFolderOf } from './albumFolderOf';

describe('albumFolderOf', () => {
  it('takes the folder above one disc of an album', () => {
    expect(albumFolderOf('Music\\Pink Floyd\\The Wall (1979)\\CD1\\')).toBe(
      'Music\\Pink Floyd\\The Wall (1979)\\',
    );
    expect(albumFolderOf('Music/The Wall/Disc 2/')).toBe('Music/The Wall/');
    expect(albumFolderOf('Music\\The Wall\\(Disc 2 of 2)\\')).toBe('Music\\The Wall\\');
    expect(albumFolderOf('Music\\The Wall\\CD 2 - Live\\')).toBe('Music\\The Wall\\');
  });

  it('keeps a folder that is not a disc, or has nothing above it', () => {
    expect(albumFolderOf('Music\\Pink Floyd\\The Wall (1979)\\')).toBe(
      'Music\\Pink Floyd\\The Wall (1979)\\',
    );
    expect(albumFolderOf('Music\\Discovery\\')).toBe('Music\\Discovery\\');
    expect(albumFolderOf('CD1\\')).toBe('CD1\\');
  });
});
