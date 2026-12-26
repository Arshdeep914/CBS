import { Redirect } from 'expo-router';

/**
 * A plain address for the terms of use, for store listings and links:
 * thebartanwala.com/terms opens the Terms & privacy page on the terms.
 */
export default function TermsRedirect() {
  return <Redirect href={{ pathname: '/legal', params: { tab: 'terms' } }} />;
}
