/**
 * The app and website always use the light (white) theme, whatever the
 * phone's or computer's dark-mode setting. To follow the system setting again,
 * return `useColorScheme()` from 'react-native' here (and in the .web file),
 * and set "userInterfaceStyle" back to "automatic" in app.json.
 */
export function useColorScheme(): 'light' | 'dark' {
  return 'light';
}
