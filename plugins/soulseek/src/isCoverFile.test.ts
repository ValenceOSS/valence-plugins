import { isCoverFile } from './isCoverFile';

describe('isCoverFile', () => {
  it('knows a cover by its name', () => {
    expect(isCoverFile('Music\\Album\\cover.jpg')).toBe(true);
    expect(isCoverFile('Music/Album/Folder.PNG')).toBe(true);
    expect(isCoverFile('Music\\Album\\back.jpg')).toBe(false);
    expect(isCoverFile('Music\\Album\\01 Cover.flac')).toBe(false);
  });
});
