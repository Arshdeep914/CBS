import { ScrollView, StyleSheet, View } from 'react-native';

import { Bullets, ContactRows, hasContactDetails, PageBody, Para, Section, Steps } from '@/components/content/page-blocks';
import { Icons } from '@/components/ui/icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import { COMPANY } from '@/constants/company';
import { useTheme } from '@/hooks/use-theme';

/**
 * How to delete your account. Google Play requires apps that let people create
 * an account to offer deletion both inside the app and on a public web page —
 * this page serves both (Account → Delete my account, and /delete-account on the website).
 *
 * There is no self-service deletion API yet, so requests go to support.
 */
export default function DeleteAccountScreen() {
  const theme = useTheme();
  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      <ScreenHeader title="Delete your account" />
      <ScrollView>
        <PageBody>
          <Section title="Delete your account" icon={Icons.trash}>
            <Para>
              You can ask us to delete your {COMPANY.name} account and the personal data linked to it at any time, from the
              app or the website.
            </Para>
          </Section>

          <Section title="How to request it" icon={Icons.support}>
            <Steps
              items={[
                'Contact our support team using the details below.',
                'Tell us the mobile number registered on your account and that you want the account deleted.',
                'We confirm the request with you, and delete the account within 30 days.',
              ]}
            />
            {hasContactDetails() ? (
              <ContactRows />
            ) : (
              <Para>Contact details will be listed here shortly.</Para>
            )}
          </Section>

          <Section title="What we delete" icon={Icons.checkCircle}>
            <Bullets
              items={[
                'Your profile: name, mobile number and email address.',
                'Saved delivery addresses, cart and wishlist.',
                'Notification tokens for your devices.',
              ]}
            />
          </Section>

          <Section title="What we keep, and for how long" icon={Icons.info}>
            <Para>
              Invoices and order records are kept as long as Indian tax and accounting law requires (generally up to 8
              years), and only for that purpose. Pending orders, returns or refunds are completed before the account is
              deleted.
            </Para>
          </Section>
        </PageBody>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
});
