import { SurfaceBlockSchema } from '@ValenceSDK/surface/SurfaceBlockSchema';
import { adminNotice } from './adminNotice';

describe('adminNotice', () => {
  it('says what an administrator needs to add, under the service’s name where given', () => {
    expect(adminNotice("Trakt's client id", 'Trakt')).toEqual({
      type: 'notice',
      tone: 'info',
      title: 'Trakt',
      text: "An administrator needs to add Trakt's client id in this plugin's settings before it can be connected.",
    });
    expect(SurfaceBlockSchema.parse(adminNotice('a Last.fm API key'))).not.toHaveProperty('title');
  });
});
