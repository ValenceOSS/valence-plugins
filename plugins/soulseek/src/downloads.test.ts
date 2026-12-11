import { aHost } from '@Shared/testing/aHost';
import { addRelease } from './addRelease';
import { filesOfBatch } from './filesOfBatch';
import { removeBatch } from './removeBatch';
import { statusOfBatches } from './statusOfBatches';
import { SETTINGS } from './testing/SETTINGS';
import { json, slskdAnswers } from './testing/slskdAnswers';

const REF = JSON.stringify({
  u: 'some one',
  d: 'Music\\Björk\\Homogenic\\',
  f: [
    ['01 Hunter.flac', 10],
    ['02 Jóga.flac', 20],
  ],
});

const aBatch = (id: string, state: string) => ({
  id,
  username: 'some one',
  transfers: [{ id: 't1', state, size: 10, bytesTransferred: 10, averageSpeed: 0 }],
});

const answering = (answer: { status: number; text: string }) =>
  aHost({
    settings: SETTINGS,
    answers: slskdAnswers({ 'POST /transfers/downloads/batches': answer }).answers,
  }).host;

describe('downloading through slskd', () => {
  it('queues a found folder as one batch, written into a folder of its own', async () => {
    const { asked, answers } = slskdAnswers({
      'POST /transfers/downloads/batches': json(201, { batch: {}, failures: [] }),
    });
    const { host } = aHost({ settings: SETTINGS, answers });

    const added = await addRelease(host, { kind: 'found', title: 'Homogenic', ref: REF });

    expect(added).toEqual({ id: expect.stringMatching(/^[0-9a-f-]{36}$/u) });

    const id = 'id' in added ? added.id : '';

    expect(JSON.parse(asked[0]?.body ?? '{}')).toEqual({
      id,
      username: 'some one',
      files: [
        { filename: 'Music\\Björk\\Homogenic\\01 Hunter.flac', size: 10 },
        { filename: 'Music\\Björk\\Homogenic\\02 Jóga.flac', size: 20 },
      ],
      options: { destination: `valence/${id}` },
    });
  });

  it('turns down what it did not find, and says why slskd would not queue it', async () => {
    const offline = answering(json(404, 'User some one appears to be offline'));

    expect(await addRelease(offline, { kind: 'found', title: 'x', ref: 'not json' })).toMatchObject(
      {
        refused: { reason: 'failed' },
      },
    );
    expect(await addRelease(offline, { kind: 'found', title: 'x', ref: REF })).toEqual({
      refused: { reason: 'peerAway', message: null },
    });
    expect(
      await addRelease(answering(json(400, 'bad')), { kind: 'found', title: 'x', ref: REF }),
    ).toEqual({ refused: { reason: 'failed', message: null } });
  });

  it('calls it a peer away only where slskd says the person sharing it is out of reach', async () => {
    const away = [
      json(
        500,
        'Failed to connect to user some one: Failed to establish a direct or indirect message connection to some one (203.0.113.7:2234)',
      ),
      json(
        500,
        'Failed to connect to user some one: Failed to negotiate message connection to some one (203.0.113.7:2234): Connection reset',
      ),
      json(500, 'The wait timed out after 5000 milliseconds'),
      { status: 500, text: 'User some one appears to be offline' },
    ];
    const failing = [
      json(
        500,
        'The server connection must be connected and logged in to connect to other users (currently: Disconnected)',
      ),
      json(500, 'Object reference not set to an instance of an object.'),
      json(500, 'Two or more files in request are duplicated'),
      { status: 500, text: '' },
      { status: 404, text: '' },
    ];

    for (const answer of away) {
      expect(await addRelease(answering(answer), { kind: 'found', title: 'x', ref: REF })).toEqual({
        refused: { reason: 'peerAway', message: null },
      });
    }

    for (const answer of failing) {
      expect(await addRelease(answering(answer), { kind: 'found', title: 'x', ref: REF })).toEqual({
        refused: { reason: 'failed', message: null },
      });
    }
  });

  it('reports each batch slskd knows, and names the shared folder of each, done or not', async () => {
    const { answers } = slskdAnswers({
      'GET /transfers/downloads/batches/b1': json(200, aBatch('b1', 'Completed, Succeeded')),
      'GET /transfers/downloads/batches/b2': json(200, aBatch('b2', 'InProgress')),
    });
    const { host } = aHost({ settings: SETTINGS, answers });

    expect((await statusOfBatches(host, { ids: ['b1', 'b2', 'gone'] })).items).toEqual([
      expect.objectContaining({ id: 'b1', state: 'done' }),
      expect.objectContaining({ id: 'b2', state: 'downloading' }),
    ]);
    expect(await filesOfBatch(host, { id: 'b1' })).toEqual({ folder: 'valence/b1' });
    expect(await filesOfBatch(host, { id: 'b2' })).toEqual({ folder: 'valence/b2' });
    expect(await filesOfBatch(host, { id: 'gone' })).toEqual({
      refused: { reason: 'notReady', message: null },
    });
  });

  it('takes every file of a batch off slskd when it is forgotten', async () => {
    const { asked, answers } = slskdAnswers({
      'GET /transfers/downloads/batches/b1': json(200, aBatch('b1', 'InProgress')),
      'DELETE /transfers/downloads/some%20one/t1?remove=true': json(204, null),
    });

    await removeBatch(aHost({ settings: SETTINGS, answers }).host, { id: 'b1' });

    expect(asked.map((one) => `${one.method} ${one.url}`)).toContain(
      'DELETE http://slskd.lan:5030/api/v0/transfers/downloads/some%20one/t1?remove=true',
    );
  });
});
