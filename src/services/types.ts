/**
 * The app's own data shapes. Screens only ever see these — the live API and the
 * demo catalogue are both mapped into them, so switching
 * EXPO_PUBLIC_USE_DEMO_PRODUCTS never touches UI code.
 */

export type ProductBadge = 'bestseller' | 'new' | 'deal' | 'trending';

export type ProductSummary = {
  /** The mappingCode — product pages and cart lines are keyed on it. */
  id: string;
  variationCode: string | null;
  name: string;
  brand: string | null;
  price: number;
  /** null when the listing doesn't include an MRP */
  mrp: number | null;
  /** 0 when there's no rating yet */
  rating: number;
  image: string | null;
  isOutOfStock: boolean;
  badge?: ProductBadge;
};

export type Category = {
  /** The category's id (the backend's categoryId). */
  code: string;
  name: string;
  image: string | null;
  /** null for a top-level category; absent when the source doesn't say. */
  parentId?: string | null;
  /** How many active sub-categories it has; absent when unknown (e.g. breadcrumb entries). */
  childCount?: number;
  /** A preview of its sub-categories (first few only; `childCount` has the real number). */
  children?: Category[];
};

/** A category found by name on the search screen. */
export type CategoryMatch = Category & { productCount: number };

/** One page of categories (top level, or one category's sub-categories). */
export type CategoryPage = {
  items: Category[];
  hasMore: boolean;
  /** Only known on the first page. */
  totalCount: number | null;
};

export type CategoryPageOptions = CacheOptions & {
  signal?: AbortSignal;
};

export type BrandPage = {
  items: Brand[];
  hasMore: boolean;
  /** How many brands there are in all, when the API says. */
  totalCount: number | null;
};

export type Brand = {
  name: string;
  /** Full-size logo, for brand tiles and the brand page. Most are small files. */
  image?: string | null;
  /** Small copy of the logo, for tiny marks (search pills, product page link). */
  thumb?: string | null;
  productCount?: number;
};

export type HomeSection = {
  code: string;
  title: string;
  products: ProductSummary[];
};

export type FilterGroup = {
  code: string;
  name: string;
  options: string[];
};

export type CatalogFilters = {
  price: { min: number; max: number } | null;
  /** Server-side filter groups (brand, colour, size, …). */
  groups: FilterGroup[];
};

/** One server-side filter choice, e.g. `{ code: 'BRAND', value: 'Havells' }`. */
export type FilterSelection = { code: string; value: string };

export type Variant = {
  /** mappingCode for this variant + seller */
  id: string;
  variationCode: string;
  label: string | null;
  price: number;
  mrp: number | null;
  rating: number;
  isOutOfStock: boolean;
  /** null when the backend doesn't say */
  available: number | null;
  /** Full-size pictures, for the main gallery. */
  images: string[];
  /** Small copies of `images`, same order: for thumbnail strips and cart/wishlist rows. */
  thumbs: string[];
  /** This variant's own specifications ("Set: 24-Piece"); empty when it has none. */
  attributes: { name: string; values: string[] }[];
  /**
   * The attribute the backend marks as the one that tells variants apart
   * (`isPrimary`), e.g. capacity: 24 — what the option chooser shows.
   */
  option: { name: string; value: string } | null;
};

export type ProductDetail = {
  id: string;
  name: string;
  brand: string | null;
  rating: number;
  reviewCount: number;
  description: string[];
  /**
   * Specifications for the whole product, for when its variants don't have
   * their own. When any variant does, the page shows the chosen variant's.
   */
  attributes: { name: string; values: string[] }[];
  /** At least one. */
  variants: Variant[];
  defaultVariantIndex: number;
};

export type CartLine = {
  /** mappingCode — every cart mutation is addressed by it */
  id: string;
  variationCode: string;
  name: string;
  variant: string | null;
  image: string | null;
  price: number;
  mrp: number | null;
  qty: number;
  /** Live sellable stock; 0 can also mean "unknown" for demo items. */
  available: number;
  isOutOfStock: boolean;
};

export type PaymentModes = { cash: boolean; online: boolean };

export type Cart = {
  lines: CartLine[];
  paymentModes: PaymentModes;
};

export type Address = {
  id: string;
  fullName: string;
  mobile: string;
  email: string;
  line1: string;
  line2: string;
  landmark: string;
  city: string;
  state: string;
  pinCode: string;
  isPrimary: boolean;
};

export type AddressInput = Omit<Address, 'id' | 'isPrimary'>;

export type OrderItem = {
  productCode: string;
  name: string;
  image: string | null;
  /** Unit price. */
  price: number;
  qty: number;
};

export type Order = {
  id: string;
  number: string;
  /** ISO date string (falls back to the backend's own text if it can't be read) */
  date: string;
  statusCode: number;
  status: string;
  total: number;
  items: OrderItem[];
};

export type PaymentMode = 'online' | 'cash';

/** What Razorpay checkout needs, as returned by the order's first step. */
export type GatewayPayment = {
  orderId: string;
  key: string;
  amount: number;
  description: string;
  prefill: { name?: string; email?: string; contact?: string };
};

export type StartOrderResult =
  | { status: 'confirmed'; orderNo: string }
  | { status: 'payment'; token: string; orderNo: string; gateway: GatewayPayment }
  | { status: 'error'; message: string };

export type GatewayResult = { paymentId: string; orderId: string; signature: string };

export type UserProfile = {
  code: string;
  name: string;
  /** Empty for customers who signed up with only a mobile number. */
  email: string;
  /** 10-digit mobile number (sign-in with OTP). */
  mobile?: string;
};

export type SignInResult = {
  jwt: string;
  pksoftToken: string;
  refreshToken?: string;
  user: UserProfile;
};

/** A WhatsApp OTP that was just sent. `token` goes back with the code (always the latest one). */
export type OtpSent = {
  token: string;
  maskedMobile: string;
  isNewCustomer: boolean;
  customerName: string | null;
  expiresInSeconds: number;
  resendAfterSeconds: number;
  message: string;
};

/** For the catalogue lists that are cached app-wide: `fresh` skips the cache (pull-to-refresh, retry). */
export type CacheOptions = { fresh?: boolean };

export type ShopService = {
  catalog: {
    /** The first page of top-level categories, shared app-wide (Home, Search, website menus). */
    categories(options?: CacheOptions): Promise<Category[]>;
    /**
     * Page `page` (from 1) of the top-level categories (`parentId` null) or of
     * one category's sub-categories. Pages must be read in order (1, 2, 3…), as
     * "load more" lists do. A category with no sub-categories gives an empty page.
     */
    categoryPage(parentId: string | null, page: number, options?: CategoryPageOptions): Promise<CategoryPage>;
    /** The category and every category above it, top level first (for breadcrumbs). */
    categoryPath(id: string, signal?: AbortSignal): Promise<Category[]>;
    /**
     * The first page of brands (A–Z), shared app-wide: Home, Search and the
     * first page of the Brands tab are one request. Not every brand: the
     * Brands tab reads the rest with `brandPage`.
     */
    brands(options?: CacheOptions): Promise<Brand[]>;
    /** Page `page` (from 1) of all brands, A–Z, for "load more" lists. */
    brandPage(page: number, options?: CategoryPageOptions): Promise<BrandPage>;
    /** One brand's details (logo, product count) by name; null when it isn't listed. */
    brand(name: string): Promise<Brand | null>;
    filters(options?: CacheOptions): Promise<CatalogFilters>;
    home(signal?: AbortSignal): Promise<HomeSection[]>;
    categoryProducts(category: string, page: number, filters: FilterSelection[], signal?: AbortSignal): Promise<ProductSummary[]>;
    sectionProducts(sectionCode: string, page: number, signal?: AbortSignal): Promise<ProductSummary[]>;
    brandProducts(brand: string, page: number, filters: FilterSelection[], signal?: AbortSignal): Promise<ProductSummary[]>;
    search(query: string, page: number, signal?: AbortSignal): Promise<ProductSummary[]>;
    /** The best few categories (any level, with products) whose name contains `query`. Never throws. */
    searchCategories(query: string, signal?: AbortSignal): Promise<CategoryMatch[]>;
    /** The best few brands (with products) whose name contains `query`. Never throws. */
    searchBrands(query: string, signal?: AbortSignal): Promise<Brand[]>;
    /** The first few products for `query`, as it's typed. Never throws. */
    suggestions(query: string, signal?: AbortSignal): Promise<ProductSummary[]>;
    product(id: string, signal?: AbortSignal): Promise<ProductDetail>;
  };
  /** Sign in / sign up with a mobile number and a WhatsApp OTP. Refusals throw ApiError. */
  auth: {
    /** Existing customer: OTP sent. Unknown number: `{ notFound: true }` (ask for a name, then `register`). */
    requestOtp(mobile: string): Promise<OtpSent | { notFound: true; mobile: string }>;
    /** New customer: sends the OTP; the account is only created by `verifyOtp`. */
    register(input: { mobile: string; name: string; email?: string }): Promise<OtpSent>;
    verifyOtp(input: { mobile: string; token: string; otp: string }): Promise<SignInResult & { isNewCustomer: boolean }>;
    /** Ends a session on the server after signing out here. Never throws. */
    signOut(session: { jwt: string; pksoftToken: string }): Promise<void>;
  };
  cart: {
    fetch(): Promise<Cart>;
    add(id: string, variationCode: string, qty: number): Promise<void>;
    remove(id: string): Promise<void>;
    /** Returns the server's quantity when it corrects ours (e.g. clamped to stock). */
    setQty(id: string, qty: number): Promise<{ acknowledged: boolean; qty: number | null }>;
  };
  push: {
    /** Validates, then registers, this device's push token for the signed-in customer. */
    register(input: { pushToken: string; platform: 'android' | 'ios'; deviceName: string; osVersion: string; appVersion: string }): Promise<void>;
    /** Forgets this device's token (sign-out). Never fails on "not found". */
    remove(token: string): Promise<void>;
  };
  counts: {
    /** Number of items in the cart and the wishlist (Count API). */
    fetch(): Promise<{ cart: number; wishlist: number }>;
  };
  wishlist: {
    list(): Promise<ProductSummary[]>;
    add(id: string): Promise<void>;
    remove(id: string): Promise<void>;
  };
  orders: {
    start(input: {
      mode: PaymentMode;
      lines: CartLine[];
      addressId: string;
      total: number;
      prefill: GatewayPayment['prefill'];
    }): Promise<StartOrderResult>;
    completePayment(token: string, payment: GatewayResult): Promise<{ ok: true } | { ok: false; message: string }>;
    cancel(token: string): Promise<void>;
    /** One page of orders. An order can continue on the next page (the API pages by product line). */
    list(page: number, pageSize: number): Promise<{ orders: Order[]; hasMore: boolean }>;
  };
  addresses: {
    list(): Promise<Address[]>;
    create(input: AddressInput): Promise<void>;
    update(id: string, input: AddressInput): Promise<void>;
    remove(id: string): Promise<void>;
    setPrimary(id: string): Promise<void>;
  };
};
