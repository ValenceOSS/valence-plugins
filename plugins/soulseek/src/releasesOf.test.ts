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

    expect(found.map((release) => [release.title, release.files])).toEqual([['Books - Dune', 1]]);
  });

  it('puts free slots and short queues first, and can leave busy people out', () => {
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
      'a - Busy [MP3 320]',
    ]);
    expect(releasesOf(responses, 'music', true)).toHaveLength(2);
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
});
