import type { SlskdResponse } from './ResponsesSchema';
import { releasesOf } from './releasesOf';

const aSong = (filename: string, more: Partial<SlskdResponse['files'][number]> = {}) => ({
  filename,
  size: 30_000_000,
  extension: 'flac',
  ...more,
});

const aResponse = (more: Partial<SlskdResponse>): SlskdResponse => ({
  username: 'someone',
  hasFreeUploadSlot: true,
  queueLength: 0,
  uploadSpeed: 1_000_000,
  files: [],
  ...more,
});

describe('releasesOf', () => {
  it('makes one release of an album whose discs are in folders of their own, with its cover', () => {
    const found = releasesOf(
      [
        aResponse({
          files: [
            aSong('@@abc\\Music\\Pink Floyd\\The Wall (1979)\\CD1\\01 In the Flesh.flac'),
            aSong('@@abc\\Music\\Pink Floyd\\The Wall (1979)\\CD2\\01 Hey You.flac'),
            aSong('@@abc\\Music\\Pink Floyd\\The Wall (1979)\\CD2\\folder.jpg', {
              extension: 'jpg',
              size: 90_000,
            }),
            aSong('@@abc\\Music\\Pink Floyd\\The Wall (1979)\\cover.jpg', {
              extension: 'jpg',
              size: 80_000,
            }),
          ],
        }),
      ],
      'music',
      false,
    );

    expect(found.map((release) => [release.title, release.files, release.sizeBytes])).toEqual([
      ['Pink Floyd - The Wall (1979) [FLAC]', 2, 60_000_000],
    ]);
    expect(JSON.parse(found[0]?.ref ?? '{}')).toEqual({
      u: 'someone',
      d: '@@abc\\Music\\Pink Floyd\\The Wall (1979)\\',
      f: [
        ['CD1\\01 In the Flesh.flac', 30_000_000],
        ['CD2\\01 Hey You.flac', 30_000_000],
        ['cover.jpg', 80_000],
      ],
    });
  });

  it('makes no release of a folder holding nothing but a cover', () => {
    expect(
      releasesOf(
        [aResponse({ files: [aSong('Music\\Album\\cover.jpg', { extension: 'jpg' })] })],
        'music',
        false,
      ),
    ).toEqual([]);
  });

  it('makes one release of each folder somebody shares, named for it and how it sounds', () => {
    const [release] = releasesOf(
      [
        aResponse({
          files: [
            aSong('@@abc\\Music\\Björk\\Homogenic (1997)\\01 Hunter.flac'),
            aSong('@@abc\\Music\\Björk\\Homogenic (1997)\\02 Jóga.flac', { bitDepth: 24 }),
            aSong('@@abc\\Music\\Björk\\Homogenic (1997)\\cover.jpg', { extension: 'jpg' }),
          ],
        }),
      ],
      'music',
      false,
    );

    expect(release).toEqual({
      ref: JSON.stringify({
        u: 'someone',
        d: '@@abc\\Music\\Björk\\Homogenic (1997)\\',
        f: [
          ['01 Hunter.flac', 30_000_000],
          ['02 Jóga.flac', 30_000_000],
          ['cover.jpg', 30_000_000],
        ],
      }),
      title: 'Björk - Homogenic (1997) [FLAC 24bit]',
      sizeBytes: 60_000_000,
      files: 2,
      sources: 1,
    });
  });

  it('keeps only books when looking for a book, and leaves out locked files', () => {
    const found = releasesOf(
      [
        aResponse({
          files: [
            aSong('Books\\Dune\\Dune.epub', { extension: '' }),
            aSong('Books\\Dune\\Dune.flac'),
            aSong('Books\\Dune\\Secret.pdf', { extension: 'pdf', isLocked: true }),
          ],
        }),
      ],
      'book',
      false,
    );

    expect(found.map((release) => [release.title, release.files])).toEqual([['Dune [EPUB]', 1]]);
  });

  it('makes each book in a folder a release of its own, and keeps an audiobook’s parts together', () => {
    const found = releasesOf(
      [
        aResponse({
          files: [
            aSong('Ebooks\\F\\Frankenstein - Mary Shelley.epub', { extension: 'epub' }),
            aSong('Ebooks\\F\\Faust - Goethe.pdf', { extension: 'pdf' }),
            aSong('Audio\\Frankenstein (Unabridged)\\Part 1.m4b', { extension: 'm4b' }),
            aSong('Audio\\Frankenstein (Unabridged)\\Part 2.m4b', { extension: 'm4b' }),
          ],
        }),
      ],
      'book',
      false,
    );

    expect(found.map((release) => [release.title, release.files])).toEqual([
      ['Frankenstein - Mary Shelley [EPUB]', 1],
      ['Faust - Goethe [PDF]', 1],
      ['Audio - Frankenstein (Unabridged)', 2],
    ]);
  });

  it('puts free slots and short queues first, and leaves busy people out while others are free', () => {
    const responses = [
      aResponse({
        username: 'busy',
        hasFreeUploadSlot: false,
        files: [aSong('a\\Busy\\1.mp3', { extension: 'mp3', bitRate: 320 })],
      }),
      aResponse({
        username: 'long',
        queueLength: 9,
        files: [aSong('a\\Long\\1.mp3', { extension: 'mp3', bitRate: 256 })],
      }),
      aResponse({
        username: 'free',
        files: [aSong('a\\Free\\1.mp3', { extension: 'mp3', isVariableBitRate: true })],
      }),
    ];

    expect(releasesOf(responses, 'music', false).map((release) => release.title)).toEqual([
      'a - Free [MP3 VBR]',
      'a - Long [MP3 256]',
    ]);
    expect(releasesOf(responses, 'music', true)).toHaveLength(2);
  });

  it('offers somebody whose uploads are busy only where nobody with a free slot has it', () => {
    const responses = [
      aResponse({
        username: 'busy',
        hasFreeUploadSlot: false,
        queueLength: 40,
        files: [aSong('Music\\Oasis\\Busy\\03 Wanted.flac', { extension: 'flac' })],
      }),
      aResponse({
        username: 'free',
        files: [aSong('Music\\Oasis\\Free\\07 Other.flac', { extension: 'flac' })],
      }),
    ];

    expect(releasesOf(responses, 'music', false, 'Wanted').map((release) => release.title)).toEqual(
      ['Oasis - Busy - 03 Wanted [FLAC]'],
    );
    expect(releasesOf(responses, 'music', false)).toHaveLength(1);
  });

  it('leaves out a folder too big to fetch again by its reference', () => {
    const files = Array.from({ length: 80 }, (_, at) =>
      aSong(`Music\\Box set\\${at.toString().padStart(3, '0')} A rather long name for a song.flac`),
    );

    expect(releasesOf([aResponse({ files })], 'music', false)).toEqual([]);
  });

  it('makes each file named for the one song wanted a release by itself', () => {
    const found = releasesOf(
      [
        aResponse({
          files: [
            aSong('@@abc\\Music\\Björk\\Homogenic (1997)\\01 Hunter.flac'),
            aSong('@@abc\\Music\\Björk\\Homogenic (1997)\\02 Jóga.flac'),
            aSong('@@abc\\Music\\Björk\\Live\\Joga (Live).mp3', {
              extension: 'mp3',
              bitRate: 320,
            }),
            aSong('@@abc\\Music\\Björk\\Live\\Jogarama.flac'),
          ],
        }),
      ],
      'music',
      false,
      'Jóga',
    );

    expect(found.map((release) => [release.title, release.files])).toEqual([
      ['Björk - Homogenic (1997) - 02 Jóga [FLAC]', 1],
      ['Björk - Live - Joga (Live) [MP3 320]', 1],
    ]);
    expect(JSON.parse(found[0]?.ref ?? '{}')).toEqual({
      u: 'someone',
      d: '@@abc\\Music\\Björk\\Homogenic (1997)\\',
      f: [['02 Jóga.flac', 30_000_000]],
    });
  });

  it('brings the cover of the album a song is on with the song', () => {
    const [found] = releasesOf(
      [
        aResponse({
          files: [
            aSong('Music\\Björk\\Homogenic\\CD1\\02 Jóga.flac'),
            aSong('Music\\Björk\\Homogenic\\cover.jpg', { extension: 'jpg', size: 1000 }),
          ],
        }),
      ],
      'music',
      false,
      'Jóga',
    );

    expect(found?.title).toBe('Björk - Homogenic - 02 Jóga [FLAC]');
    expect(JSON.parse(found?.ref ?? '{}')).toMatchObject({
      f: [
        ['CD1\\02 Jóga.flac', 30_000_000],
        ['cover.jpg', 1000],
      ],
    });
  });
});
