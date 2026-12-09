/**
 * Company facts used by the static pages (Help & FAQs, Returns & refunds,
 * Terms & privacy, About). Everything a customer reads as a promise lives here,
 * so it can be checked and changed in one place.
 *
 * Business details as given by the client (9 Dec 2026). STILL TO CONFIRM before
 * release: the Grievance Officer (empty fields are simply not shown), the
 * return window, and the website address.  Empty ones are hidden in the app.
 */
export const COMPANY = {
  name: 'TheBartanwala',
  tagline: 'Your Kitchen, Our Priority',
  /** What we sell — shown on About; matches the categories on the logo. */
  range: ['Stainless steel', 'Brass', 'Copper', 'Plastic', 'Glassware', 'Kitchen essentials'],

  /** Registered business name for the legal pages; falls back to `name`. */
  legalName: 'Chhabra Bartan Store',
  /** Registered office address (legal pages, About, website footer). */
  address: 'Dhani Masit, Abohar, Punjab 152116',
  /** GST registration, shown with the seller details. */
  gstin: '03AAOFC5558P1ZU',

  /**
   * Grievance Officer, required on the platform by the Consumer Protection
   * (E-Commerce) Rules, 2020. Until it's filled in, complaints go to the
   * support email.
   */
  grievanceOfficer: { name: '', email: '', phone: '' },

  // contact — leave empty to hide the row
  supportEmail: 'info@cbskitchenware.com',
  supportPhone: '+91 95170 00076',
  /** WhatsApp number with country code, digits only, e.g. 919876543210. */
  whatsapp: '919517000076',
  supportHours: 'Monday to Saturday, 10 am – 6 pm',
  website: '',

  // policy (drafts — confirm)
  dispatchTime: '24–48 hours',
  /** How long after delivery a damaged / wrong item can be reported (draft: not yet confirmed). */
  returnReportWindow: '48 hours',
  /** Refund time once a return is approved. */
  refundTime: '5–7 business days',

  /** Shown at the top of Terms & privacy; update whenever their text changes. */
  policiesUpdated: '9 October 2026',
};

export const companyLegalName = () => COMPANY.legalName || COMPANY.name;
