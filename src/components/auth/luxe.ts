import { Platform, type TextStyle, type ViewStyle } from 'react-native';

/**
 * The finer look of the sign-in flow: a deep crimson button with a satin
 * gradient, ivory fields with soft layered shadows, and an antique-brass
 * accent (a nod to the brass ware the shop sells) for finished states.
 * Used only by the auth components, so the rest of the app is unaffected.
 */
export const Luxe = {
  /** Antique brass: the accent line under titles and the frame of filled OTP boxes. */
  brass: '#B8955A',
  brassSoft: '#E8DCC4',
  /** Ivory field fill at rest; turns pure white when focused. */
  ivory: '#FCFBF8',
  fieldRadius: 14,
  fieldHeight: 58,
  /** Field at rest: barely lifted off the page. */
  restShadow: '0 1px 2px rgba(60, 30, 20, 0.05), 0 6px 16px -8px rgba(60, 30, 20, 0.14)',
  /** Field in focus: a soft brand halo plus a warm glow below. */
  focusShadow: (halo: string) => `0 0 0 4px ${halo}, 0 10px 24px -12px rgba(200, 16, 24, 0.45)`,
  /** The primary button: lit edge on top, a crimson glow beneath. */
  buttonShadow:
    'inset 0 1px 0 rgba(255, 255, 255, 0.28), inset 0 -2px 0 rgba(0, 0, 0, 0.12), 0 12px 24px -10px rgba(200, 16, 24, 0.6)',
  /** Satin crimson, lighter at the top like light falling on lacquer. */
  buttonGradient: 'linear-gradient(180deg, #F0353B 0%, #E3121A 48%, #B90E15 100%)',
  buttonGradientPressed: 'linear-gradient(180deg, #D9242A 0%, #C40F16 50%, #9E0B11 100%)',
  /** The light streak that glides across the button once it becomes ready. */
  sheenGradient: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.38) 50%, rgba(255,255,255,0) 100%)',
  /** Field labels: small, spaced-out capitals (screen readers still get the normal words). */
  label: { fontSize: 12, fontWeight: '700', letterSpacing: 1.3, textTransform: 'uppercase' } satisfies TextStyle,
  /** Short brass rule under the step title. */
  ruleGradient: 'linear-gradient(90deg, #B8955A 0%, #D9C08E 60%, rgba(217,192,142,0) 100%)',
};

/** A CSS gradient as a style: `experimental_backgroundImage` on phones, `backgroundImage` on the web. */
export function gradient(css: string): ViewStyle {
  return (Platform.OS === 'web' ? { backgroundImage: css } : { experimental_backgroundImage: css }) as ViewStyle;
}
