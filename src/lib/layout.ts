import { Platform, useWindowDimensions } from 'react-native';

/**
 * Responsive layout for the website. The phone app always uses the mobile
 * layout; the web build switches to a desktop layout (top navigation, wider
 * pages, more columns) on screens at least DESKTOP_MIN wide.
 */
export const IS_WEB = Platform.OS === 'web';

/** Width from which the website shows its desktop layout. */
export const DESKTOP_MIN = 1024;

/** Max content width: phone-style column vs. desktop page. */
export const MOBILE_CONTENT_MAX = 900;
export const DESKTOP_CONTENT_MAX = 1240;

export function useLayout() {
  const { width, height } = useWindowDimensions();
  const isDesktop = IS_WEB && width >= DESKTOP_MIN;
  return {
    width,
    height,
    isDesktop,
    /** Width of the centred content column. */
    contentWidth: Math.min(width, isDesktop ? DESKTOP_CONTENT_MAX : MOBILE_CONTENT_MAX),
    contentMax: isDesktop ? DESKTOP_CONTENT_MAX : MOBILE_CONTENT_MAX,
  };
}
