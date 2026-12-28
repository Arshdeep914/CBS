/**
 * Every backend route the app talks to, in one place. Mirrors the web
 * storefronts (registration follows the Sardar Times site's v2 flow). Paths are relative — the axios client supplies the base URL.
 */
export const ENDPOINTS = {
  APP: {
    /**
     * Remote app configuration (logo, tabs), called at launch before sign-in.
     * PROPOSED path — the backend team is building it; update to the final one.
     */
    CONFIGURATION: 'api/pk/Customer/configuration',
  },
  /** Device registration for push notifications. Need the signed-in customer's JWT (401 otherwise). */
  MOBILE: {
    VALIDATE_DEVICE: 'api/Mobile/ValidateDevice',
    REGISTER_DEVICE: 'api/Mobile/RegisterDevice',
  },
  /**
   * Sign in / sign up with a mobile number and a WhatsApp OTP (guide:
   * MarketplaceCustomerMobileSignIn_API.pdf). Called signed out — never with X-AUTH.
   */
  MOBILE_SIGN_IN: {
    /** Sends the OTP to an existing customer, or answers 167 (no account with this number). */
    REQUEST_OTP: 'api/pk/MarketplaceCustomerMobileSignIn/RequestOtp',
    /** After 167: takes the name (and optional email) and sends the OTP. Nothing is saved yet. */
    REGISTER: 'api/pk/MarketplaceCustomerMobileSignIn/Register',
    /** Checks the OTP, creates the account if new, and returns the session (as Customer/auth). */
    VERIFY_OTP: 'api/pk/MarketplaceCustomerMobileSignIn/VerifyOtp',
  },
  /** The signed-in session. Both need X-AUTH; see api/session.ts. */
  AUTH: {
    /** Exchanges the refresh token for a new set of tokens. Works once per refresh token. */
    REFRESH_TOKEN: 'api/Auth/refresh-token',
    /** Ends this device's session and deletes its refresh token. */
    LOGOUT: 'api/Auth/logout',
  },
  MARKETPLACE: {
    /**
     * The store's brands (POST, no sign-in): `{ pageNo, pageSize, onlyWithProducts }`
     * → `{ items, hasMore, … }`. The server caps pageSize at 100.
     */
    BRANDS: 'api/pk/Marketplace/Brands',
    /** Categories of every level whose name contains `searchText` (same body and paging as Brands). */
    CATEGORIES: 'api/pk/Marketplace/Categories',
  },
  CUSTOMER: {
    /** v2 sign-up: the customer chooses their password up front, then verifies an emailed OTP. */
    REGISTER: 'api/pk/Customer/v2/register',
    VERIFY_OTP: 'api/pk/Customer/v2/verify-otp',
    LOGIN: 'api/pk/Customer/auth',
    FORGET_PASSWORD: 'api/pk/Customer/forget-password',
    FORGET_PASSWORD_OTP: 'api/pk/Customer/verify-forget-password-otp',
    VERIFY_CSRF: 'api/pk/Customer/verify-cs',

    /**
     * Category tree (Website_Category_API_Flow.pdf), all GET and paged by cursor:
     * `categories/roots`, `categories/{id}/children`, `categories/{id}/path`.
     * Query: pageSize (1-200), cursor (the previous page's nextCursor), depth (0-2), childLimit (1-50).
     */
    CATEGORIES: 'api/pk/Customer/categories',
    DETAILS: 'api/pk/Customer/load/details',
    CATEGORY_PRODUCTS: 'api/pk/Customer/loadCategoryProducts',
    TAG_PRODUCTS: 'api/pk/Customer/loadTagWiseProducts',
    PRODUCT: 'api/pk/Customer/product',
    FILTERS: 'api/pk/Customer/filters',
    BRAND: 'api/pk/Customer/brand',

    BAG: 'api/pk/Customer/Bag',
    CART: 'api/pk/Customer/Cart',
    /** Reads the wishlist (POST with `mappingCodes: []`). */
    CHECKLIST: 'api/pk/Customer/CheckList',
    /** `/{uid}` — cart and wishlist badge counts (as on the Chicstylista storefront). */
    COUNT: 'api/pk/Customer/Count',

    /** `/add` and `/remove`. */
    WISHLIST: 'api/pk/Customer/wishlist',
  },
  ORDER: {
    PROCEED: 'api/pk/Order/proceed',
    SUCCESS: 'api/pk/Order/success',
    CANCEL: 'api/pk/Order/cancel',
    USER_ORDERS: 'api/pk/User/Orders',
  },
  ADDRESS: {
    LIST: 'api/pk/Customer/Address/List',
    CREATE: 'api/pk/Customer/Address/Create',
    UPDATE: 'api/pk/Customer/Address/Update',
    DELETE: 'api/pk/Customer/Address/Delete',
    SET_PRIMARY: 'api/pk/Customer/Address/Primary',
  },
} as const;
