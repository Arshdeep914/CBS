import { Redirect } from 'expo-router';

/**
 * A plain address for the privacy policy, for store listings and links:
 * thebartanwala.com/privacy-policy opens the Terms & privacy page on the
 * privacy part.
 */
export default function PrivacyPolicyRedirect() {
  return <Redirect href={{ pathname: '/legal', params: { tab: 'privacy' } }} />;
}
