import type { ValenceHost } from '@ValenceSDK/host/ValenceHost';
import { CARRY_ON } from './CARRY_ON';

const CARRY_ON_GAP_SECONDS = 5;

/**
 * Queues the next step of somebody's import as a job, so it carries on in the background without
 * anybody pressing anything. While one waits to start, another isn't queued.
 *
 * @param valence - The host.
 * @param profileId - Whose import.
 * @param afterSeconds - How long the step waits before it may run.
 * @returns Nothing once it is queued.
 */
const carryOnLater = async (
  valence: ValenceHost,
  profileId: string,
  afterSeconds: number = CARRY_ON_GAP_SECONDS,
): Promise<void> => {
  await valence.jobs.enqueue(CARRY_ON, null, {
    key: `${CARRY_ON}:${profileId}`,
    profileId,
    afterSeconds,
  });
};

export { carryOnLater };
