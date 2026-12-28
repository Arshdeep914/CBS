/**
 * Wire types — exactly what the backend sends. Screens never use these
 * directly; `src/services/live` maps them into the app's own types.
 */

/** Every endpoint answers with this envelope. */
export type ApiEnvelope<T> = {
  status: number;
  messageCode: number;
  message: string;
  data: T;
};

/** `status: 200` alone doesn't mean success — always check `messageCode`. */
export const MESSAGE_CODE = {
  SUCCESS: 100,
  NO_RECORD: 101,
  NOT_VERIFIED: 102,
  ACCOUNT_INACTIVE: 103,
  ALREADY_EXISTS: 108,
  VALIDATION_FAILED: 126,
  ECHOED_BAG: 128,
  /** With HTTP 401: this session was ended by a sign-in elsewhere. */
  SIGNED_IN_ELSEWHERE: 154,
} as const;

/* ------------------------------- catalogue ------------------------------- */

export type ApiImage = {
  isPrimary: boolean;
  productCode: string | null;
  variationCode: string | null;
  image: string;
  /** Small WEBP copy for cards and lists; falls back to the original address when none exists. */
  thumbnailImage?: string | null;
  order: number;
};

export type ApiProduct = {
  product: string;
  price: number;
  mrp?: number;
  rating: number;
  images: ApiImage[];
  /** null for products not yet mapped to a seller price */
  mappingCode: string | null;
  variationCode: string | null;
  isFavourite: boolean;
  isOutOfStock: boolean;
};

export type ApiProductGroup = {
  tag: string;
  code: string;
  order: number;
  products: ApiProduct[];
};

/** One brand from Marketplace/Brands. */
export type ApiMarketplaceBrand = {
  ref: string;
  name: string;
  logoUrl?: string | null;
  websiteImage?: string | null;
  /** Small copy of websiteImage; the original address when there's no thumbnail. */
  websiteImageThumb?: string | null;
  productCount?: number;
  storeCount?: number;
};

export type ApiMarketplaceBrandPage = {
  items: ApiMarketplaceBrand[] | null;
  pageNo: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasMore: boolean;
};

/** One category from Marketplace/Categories (search by name). */
export type ApiMarketplaceCategory = {
  /** The same id as `categoryId` in the category tree. */
  ref: string;
  parentId: string | null;
  name: string;
  imageUrl?: string | null;
  imageThumb?: string | null;
  websiteImage?: string | null;
  logoImage?: string | null;
  subCategoryCount?: number;
  /** Includes the products of its sub-categories. */
  productCount?: number;
};

/** A category from the categories/* endpoints. */
export type ApiWebCategory = {
  categoryId: string;
  parentId: string | null;
  name: string;
  slug?: string;
  imageUrl?: string | null;
  /** Small copy of imageUrl; the original address when there's no thumbnail. */
  imageThumb?: string | null;
  websiteImage?: string | null;
  logoImage?: string | null;
  level?: number;
  /** Absent on `path` entries. */
  childCount?: number;
  hasChildren?: boolean;
  /** Preview of sub-categories (up to childLimit, `depth` levels). */
  children?: ApiWebCategory[] | null;
};

export type ApiWebCategoryPage = {
  parentId: string | null;
  items: ApiWebCategory[] | null;
  pageSize: number;
  hasMore: boolean;
  nextCursor: string | null;
  /** First page only. */
  totalCount?: number | null;
};

export type ApiFilterHeader = {
  name: string;
  code: string;
  childs: { childName: string; childCode: string }[];
};

export type ApiFilters = {
  priceDetails: { minPrice: number; maxPrice: number };
  headers: ApiFilterHeader[];
};

/** A filter selection as the listing endpoints expect it. */
export type ApiFilterSelection = { code: string; typeName: string };

/** `Customer/brand` rows use their own shape, with pricing nested on `sellerPrice`. */
export type ApiBrandProduct = {
  product?: string;
  variationName?: string;
  p_Image?: string;
  v_Image?: string;
  /** Small copies of p_Image / v_Image. */
  p_ThumbnailImage?: string | null;
  v_ThumbnailImage?: string | null;
  sellerPrice?: {
    mappingCode?: string;
    variationCode?: string;
    price?: number;
    mrp?: number;
    rating?: number;
    isOutOfStock?: boolean;
  } | null;
};

export type ApiSellerPrice = {
  productCode: string;
  variationCode: string;
  mrp: number;
  price: number;
  rating: number | null;
  totalReviews?: number;
  isOutOfStock: boolean;
  mappingCode: string;
};

export type ApiVariant = {
  product: string;
  brandName: string | null;
  variationName: string | null;
  mrp: number;
  price: number;
  rating: number;
  productRating?: number;
  productTotalReviews?: number;
  avail: number;
  isOutOfStock: boolean | null;
  keyDescription: string | null;
  images: ApiImage[];
  /** absent on sparse catalogue rows — always guard before reading */
  sellerPrice?: ApiSellerPrice | null;
  sellers?: ApiSellerPrice[];
  /** This variation's own specifications ("Set: 24-Piece"). */
  variationAttributes?: ApiVariationAttribute[] | null;
};

export type ApiVariationAttribute = {
  attributeName?: string | null;
  value?: string | null;
  isPrimary?: boolean;
};

export type ApiProductDetail = {
  product: ApiVariant;
  variations: ApiVariant[];
  /**
   * Every value of every attribute across all the variations together (a
   * summary for filters), not one variation's: those are `variationAttributes`.
   */
  attributes: { name: string; details: { name: string }[] }[];
};

/* --------------------------------- cart --------------------------------- */

export type ApiCartItem = {
  availableStock: number;
  variationCode: string;
  variationName: string | null;
  productCode: string;
  product: string;
  mrp: number;
  price: number;
  image: string | null;
  /** Small WEBP copy for cards and lists; falls back to the original address when none exists. */
  thumbnailImage?: string | null;
  isStockOut: boolean;
  qty: number;
  sellerPriceDTO?: { mappingCode?: string } | null;
};

export type ApiCartMutation = { cartCount?: number };

/* --------------------------- app configuration --------------------------- */

/**
 * `GET configuration` → `data`. Every field is optional: anything missing or
 * invalid falls back to the app's built-in value.
 */
export type ApiAppConfig = {
  /** Logo shown inside the app. A URL string, or an object with its pixel size. */
  logo?: string | { url?: string; width?: number; height?: number } | null;
  /** Alternative to `logo` when only a URL is sent. */
  logoUrl?: string | null;
};

/** Body of `Mobile/ValidateDevice` and `Mobile/RegisterDevice`. */
export type ApiDevice = {
  /** This app install's id — the push token itself (the backend asked for both to be the same). */
  deviceId: string;
  deviceName: string;
  platform: string;
  osVersion: string;
  appVersion: string;
  pushToken: string;
};

/** Count/{uid}: the header badge numbers. */
export type ApiCounts = { cartCount?: number; wishlistCount?: number; isRandom?: boolean };

/** A CheckList (wishlist) row. Pricing sits on `sellerPriceDTO`, with root-level fallbacks. */
export type ApiWishlistItem = {
  mappingCode?: string;
  variationCode?: string;
  product?: string;
  productName?: string;
  name?: string;
  variationName?: string | null;
  image?: string | null;
  /** Small WEBP copy for cards and lists; falls back to the original address when none exists. */
  thumbnailImage?: string | null;
  price?: number;
  mrp?: number;
  rating?: number;
  isStockOut?: boolean;
  isOutOfStock?: boolean;
  sellerPriceDTO?: Partial<ApiSellerPrice> | null;
  sellerPrice?: Partial<ApiSellerPrice> | null;
};

/* ------------------------------- address -------------------------------- */

export type ApiAddress = {
  id?: string | number;
  code?: string | number;
  fullName?: string;
  mobileNo?: string;
  email?: string;
  addressLine1?: string;
  addressLine2?: string;
  landMark?: string;
  cityName?: string;
  stateName?: string;
  countryName?: string;
  pinCode?: string;
  isPrimary?: boolean;
};

/* -------------------------------- orders -------------------------------- */

/** One product line of an order; `User/Orders` returns these, several per order. */
export type ApiOrderLine = {
  orderCode: string;
  orderNo: string;
  /** "06 Oct 2026 04:47 PM" */
  orderDate: string;
  /** A label such as "New Order", "Processing", "Cancelled" (older builds sent a number). */
  status: string | number;
  productCode: string;
  productName: string;
  /** Can be a Windows-style path: http://host\Uploads\… */
  image: string | null;
  /** Line total (unit price × quantity), not the unit price. */
  amount: number;
  quantity: number;
};

/** `User/Orders` pages by product line, and says how many pages there are. */
export type ApiOrdersPage = {
  currentPageNo?: number;
  currentPageSize?: number;
  totalPageCount?: number;
  orders?: ApiOrderLine[];
};

/** `Order/proceed` hands back the token every later call in the flow needs. */
export type ApiProceedOrder = {
  token?: string;
  orderNo?: string;
  orderId?: string;
  razorpayOrderId?: string;
  receiptNo?: string;
  key?: string;
};

export const PAYMENT_MODE = { CASH: 1, ONLINE: 2 } as const;

/* --------------------------------- auth --------------------------------- */

export type ApiLogin = {
  token: string;
  pksoft_token: string;
  /** Buys the next set of tokens, once, within 7 days (mobile sign-in only). */
  refreshToken?: string;
  userModel: { code: string; name: string; userName: string };
};

export type ApiOtpToken = { token: string };

/** Mobile sign-in message codes (see MESSAGE_CODE for the shared ones). */
export const MOBILE_SIGN_IN_CODE = {
  /** No account has this number: ask for a name, then call Register. Not an error. */
  CUSTOMER_NOT_FOUND: 167,
  /** Wait before asking again; `data.resendAfterSeconds`. */
  TOO_MANY_REQUESTS: 165,
  /** Wrong / expired / used-up OTP. */
  OTP_INVALID: 164,
  /** Start again from the mobile number. */
  RESTART: 105,
} as const;

/** RequestOtp / Register success: the OTP went out on WhatsApp. */
export type ApiOtpSent = {
  token: string;
  maskedMobileNo: string;
  isNewCustomer: boolean;
  customerName: string | null;
  expiresInSeconds: number;
  resendAfterSeconds: number;
};

/** VerifyOtp success: the same session as Customer/auth, plus the customer card. */
export type ApiMobileSession = ApiLogin & {
  isNewCustomer: boolean;
  customer?: {
    userId: string;
    userName: string;
    name: string | null;
    emailId: string | null;
    mobileNo: string;
    subFirmName: string | null;
  };
};
