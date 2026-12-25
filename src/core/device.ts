import { isInstalled } from './install';
/**
 * Safari on iPhone and iPad can clear what a website saved after about seven days of use without a visit. The same site
 * opened from the home screen is counted on its own, but starts empty: nothing moves over from Safari.
 */
export const mayForget = (ua = navigator.userAgent, touch = navigator.maxTouchPoints, installed = isInstalled()) =>
  !installed && (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch > 1));
