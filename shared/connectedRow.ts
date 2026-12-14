import type { SurfaceAction } from '@ValenceSDK/surface/SurfaceActionSchema';
import type { SurfaceBlock } from '@ValenceSDK/surface/SurfaceBlockSchema';
import { shownAs } from './shownAs';

/**
 * The row saying an account is connected, and as whom where that is known, with a Disconnect
 * button at its end, so the row itself does nothing when pressed.
 *
 * @param service - The service's name.
 * @param account - The name the account goes by, where it is known.
 * @param disconnect - The action that disconnects it.
 * @returns The row.
 */
const connectedRow = (
  service: string,
  account: string | null,
  disconnect: SurfaceAction,
): Extract<SurfaceBlock, { type: 'row' }> => ({
  type: 'row',
  label: service,
  detail: account === null ? 'Connected' : shownAs(`Connected as ${account}`, 120),
  icon: 'check',
  action: disconnect,
  actionLabel: 'Disconnect',
});

export { connectedRow };
