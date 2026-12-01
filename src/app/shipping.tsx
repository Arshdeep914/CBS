import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Bullets, ContactRows, hasContactDetails, LinkRow, PageBody, Para, Section } from '@/components/content/page-blocks';
import { Icons } from '@/components/ui/icon';
import { ScreenHeader } from '@/components/ui/screen-header';
import { COMPANY } from '@/constants/company';
import { useTheme } from '@/hooks/use-theme';

/** Shipping & delivery policy (payment gateways and the Play Store expect one for physical goods). */
export default function ShippingScreen() {
  const theme = useTheme();
  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      <ScreenHeader title="Shipping & delivery" />
      <ScrollView>
        <PageBody>
          <Section title="Where we deliver" icon={Icons.location}>
            <Para>
              We deliver across India to the address you choose at checkout. If a pin code can’t be served, we’ll let you
              know before dispatch and refund any amount paid.
            </Para>
          </Section>

          <Section title="Dispatch and delivery time" icon={Icons.truck}>
            <Bullets
              items={[
                `Orders are packed and dispatched within ${COMPANY.dispatchTime} of confirmation (excluding Sundays and public holidays).`,
                'Delivery usually takes 3–7 business days after dispatch, depending on your location and the courier.',
                'Large or heavy items, and remote areas, can take a little longer.',
              ]}
            />
          </Section>

          <Section title="Shipping charges" icon={Icons.rupee}>
            <Para>
              Any delivery or platform charge is shown in the bill on the cart page before you pay. The amount you see
              there is the amount you pay — there are no hidden charges at the door.
            </Para>
          </Section>

          <Section title="Tracking your order" icon={Icons.orders}>
            <Para>
              You can follow every order in My orders. We also send order updates as notifications in the app.
            </Para>
          </Section>

          <Section title="Receiving your order" icon={Icons.box}>
            <Bullets
              items={[
                'Please check the package when it arrives. If it’s damaged or opened, note it with the courier and tell us.',
                `Report a damaged, wrong or missing item within ${COMPANY.returnReportWindow} of delivery — see Returns & refunds.`,
                'If a delivery fails because nobody was available or the address was wrong, the courier may try again or return the parcel to us; we’ll contact you about re-delivery or a refund.',
              ]}
            />
          </Section>

          <Section title="Questions about a delivery?" icon={Icons.support}>
            {hasContactDetails() && <ContactRows />}
            <LinkRow icon={Icons.refresh} label="Returns & refunds" detail="Damaged or wrong item?" onPress={() => router.push('/returns')} />
            <LinkRow icon={Icons.help} label="Help & FAQs" detail="Answers to common questions" onPress={() => router.push('/help')} />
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
