import type { SurfaceBlock } from '@ValenceSDK/surface/SurfaceBlockSchema';

/**
 * The notice a page shows in place of a way to connect a service, until an administrator has added
 * what the plugin needs to connect it.
 *
 * @param needed - What the administrator needs to add, such as `Trakt's client id`.
 * @param service - The service, as the notice's title, where the page doesn't already say it.
 * @returns The notice.
 */
const adminNotice = (needed: string, service?: string): SurfaceBlock => ({
  type: 'notice',
  tone: 'info',
  ...(service === undefined ? {} : { title: service }),
  text: `An administrator needs to add ${needed} in this plugin's settings before it can be connected.`,
});

export { adminNotice };
