import { View } from 'react-native';

import { ICON_PATHS } from '@/components/ui/icon-paths';

/**
 * Website icon: the Material Symbols glyph drawn as inline SVG. The icon font
 * isn't used on the web — it is a 1 MB .ttf that many servers (IIS by
 * default) refuse to serve, which left every icon blank.
 */
export function SvgIcon({ name, color, size }: { name: string; color: string; size: number }) {
  const d = ICON_PATHS[name];
  return (
    <View style={{ width: size, height: size }}>
      {d ? (
        <svg width={size} height={size} viewBox="0 0 960 960" aria-hidden="true" focusable="false" style={{ display: 'block' }}>
          {/* glyph outlines are y-up; flip into SVG's y-down space */}
          <path d={d} fill={color} transform="matrix(1 0 0 -1 0 960)" />
        </svg>
      ) : null}
    </View>
  );
}
