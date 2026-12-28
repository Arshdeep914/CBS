import { isAxiosError } from 'axios';

import { ApiError, get, isCancel, post, resolveImageUrl, thumbnailUrl } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import type {
  ApiBrandProduct,
  ApiFilters,
  ApiImage,
  ApiMarketplaceBrandPage,
  ApiMarketplaceCategory,
  ApiProduct,
  ApiProductDetail,
  ApiProductGroup,
  ApiSellerPrice,
  ApiVariant,
  ApiVariationAttribute,
  ApiWebCategory,
  ApiWebCategoryPage,
} from '@/api/types';
import type {
  Brand,
  BrandPage,
  CatalogFilters,
  Category,
  CategoryMatch,
  CategoryPage,
  FilterSelection,
  HomeSection,
  ProductDetail,
  ProductSummary,
  ShopService,
  Variant,
} from '@/services/types';

/* ------------------------------------------------------------------ */
/*  mapping                                                            */
/* ------------------------------------------------------------------ */

/**
 * Search results (`load/details?product=`) carry a doubled folder in their
 * picture addresses, `…/Products/1/1/<product>/<file>`, which the server
 * refuses with 401, so every result showed the placeholder. The file is at
 * `…/Products/1/<product>/<file>`. Checked on 79 results (Dec 2026).
 * Correct addresses pass through untouched, so this is safe once it's fixed.
 */
const DOUBLED_FOLDER = /\/Products\/1\/1\/(?=[0-9a-f-]{36}\/)/i;
function productImage(url: string | null | undefined) {
  return url ? url.replace(DOUBLED_FOLDER, '/Products/1/') : url;
}

/** Primary first, then by order; each picture with its small copy (used on cards and strips). */
function sortedImages(images: ApiImage[] | undefined) {
  return [...(images ?? [])]
    .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.order - b.order)
    .map((img) => ({
      full: resolveImageUrl(productImage(img.image)),
      thumb: thumbnailUrl(productImage(img.thumbnailImage), productImage(img.image)),
    }))
    .filter((img): img is { full: string; thumb: string } => !!img.full && !!img.thumb);
}

/**
 * Variants the backend hasn't priced yet come back with price 0 and an all-zero
 * mappingCode. They can't be bought (and that code would be sent to the cart),
 * so they're never listed.
 */
const EMPTY_GUID = /^0{8}-0{4}-0{4}-0{4}-0{12}$/;
function isSellable(mappingCode: string | null | undefined, price: unknown) {
  return !!mappingCode && !EMPTY_GUID.test(mappingCode) && Number(price) > 0;
}

/** Products without a usable mappingCode or price can't be opened or carted, so they're dropped. */
function toSummary(raw: ApiProduct | null | undefined): ProductSummary | null {
  const name = (raw?.product ?? '').trim();
  if (!raw || !name || !isSellable(raw.mappingCode, raw.price)) return null;
  const price = Number(raw.price) || 0;
  const mrp = Number(raw.mrp) || 0;
  return {
    id: raw.mappingCode!,
    variationCode: raw.variationCode ?? null,
    name,
    brand: null,
    price,
    mrp: mrp > 0 ? mrp : null,
    rating: Number(raw.rating) || 0,
    // cards are small: the thumbnail is plenty
    image: sortedImages(raw.images)[0]?.thumb ?? null,
    isOutOfStock: Boolean(raw.isOutOfStock),
  };
}

function toSummaries(list: (ApiProduct | null | undefined)[] | null | undefined) {
  return (Array.isArray(list) ? list : []).map(toSummary).filter((p): p is ProductSummary => p !== null);
}

/**
 * Customer/brand points its images at variation folders
 * (`/Uploads/<store>/Products/2/<product>/<variation>/<file>`) that the server
 * refuses with 401, so every brand page showed blank cards. The same file is
 * served from the product folder (`…/Products/1/<product>//<file>`), which is
 * the path product pages get. Checked on all 56 brand products (Dec 2026).
 * Drop this once the backend sends working paths.
 */
const BRAND_VARIATION_IMAGE = /\/Products\/2\/([0-9a-f-]{36})\/[0-9a-f-]{36}\//i;
function brandImage(url: string | null | undefined) {
  return url ? url.replace(BRAND_VARIATION_IMAGE, '/Products/1/$1//') : url;
}

/** The brand endpoint nests pricing on `sellerPrice` and uses flat image fields. */
function brandRowToSummary(raw: ApiBrandProduct, brand: string): ProductSummary | null {
  const seller = raw.sellerPrice ?? {};
  const product = (raw.product ?? '').trim();
  if (!product || !isSellable(seller.mappingCode, seller.price)) return null;
  // brand rows are one per variant, so say which one
  const variant = (raw.variationName ?? '').trim();
  const mrp = Number(seller.mrp) || 0;
  return {
    id: seller.mappingCode!,
    variationCode: seller.variationCode ?? null,
    name: variant && !product.toLowerCase().includes(variant.toLowerCase()) ? `${product} (${variant})` : product,
    brand,
    price: Number(seller.price) || 0,
    mrp: mrp > 0 ? mrp : null,
    rating: Number(seller.rating) || 0,
    image: raw.v_Image
      ? thumbnailUrl(brandImage(raw.v_ThumbnailImage), brandImage(raw.v_Image))
      : thumbnailUrl(brandImage(raw.p_ThumbnailImage), brandImage(raw.p_Image)),
    isOutOfStock: Boolean(seller.isOutOfStock),
  };
}

/** Listings answer with either a flat product list or `{ tag, products }` groups. */
function flattenGroups(data: (ApiProduct | ApiProductGroup)[] | null | undefined) {
  if (!Array.isArray(data)) return [];
  return data.flatMap((entry) =>
    entry && Array.isArray((entry as ApiProductGroup).products)
      ? (entry as ApiProductGroup).products
      : [entry as ApiProduct],
  );
}

/** `keyDescription` is backend-authored HTML; keep the text, drop the markup. */
function htmlToParagraphs(html: string | null | undefined) {
  if (!html) return [];
  return html
    .replace(/<\s*br\s*\/?\s*>/gi, '\n')
    .replace(/<\/\s*(p|div|li|h[1-6])\s*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function pickSeller(variant: ApiVariant): ApiSellerPrice | null {
  const all = variant.sellers?.length ? variant.sellers : variant.sellerPrice ? [variant.sellerPrice] : [];
  const sellers = all.filter((s) => isSellable(s.mappingCode, s.price));
  return sellers.find((s) => !s.isOutOfStock) ?? sellers[0] ?? null;
}

/** A variation's own attributes, as name → values, in the order sent. */
function variationSpecs(rows: ApiVariationAttribute[] | null | undefined) {
  const specs: { name: string; values: string[] }[] = [];
  for (const row of rows ?? []) {
    const name = row.attributeName?.trim();
    const value = row.value?.trim();
    if (!name || !value) continue;
    const spec = specs.find((s) => s.name.toLowerCase() === name.toLowerCase());
    if (!spec) specs.push({ name, values: [value] });
    else if (!spec.values.includes(value)) spec.values.push(value);
  }
  return specs;
}

/** The attribute marked as telling this variation apart from the others. */
function primaryOption(rows: ApiVariationAttribute[] | null | undefined) {
  const row = (rows ?? []).find((r) => r.isPrimary && r.attributeName?.trim() && r.value?.trim());
  return row ? { name: row.attributeName!.trim(), value: row.value!.trim() } : null;
}

function toDetail(data: ApiProductDetail, routeId: string): ProductDetail {
  const base = data.product;
  const rows = data.variations?.length ? data.variations : [base];
  const fallbackImages = sortedImages(base.images);

  const variants: Variant[] = rows.flatMap((row): Variant[] => {
    const seller = pickSeller(row);
    // a variant with no seller price can't be bought — unless it's all there is,
    // in which case the route's mappingCode is still a valid cart key
    if (!seller && rows.length > 1) return [];
    const mrp = Number(seller?.mrp ?? row.mrp) || 0;
    const own = sortedImages(row.images);
    const images = own.length > 0 ? own : fallbackImages;
    return [
      {
        id: seller?.mappingCode ?? routeId,
        variationCode: seller?.variationCode ?? '',
        label: row.variationName?.trim() || null,
        price: Number(seller?.price ?? row.price) || 0,
        mrp: mrp > 0 ? mrp : null,
        rating: Number(seller?.rating ?? row.rating) || 0,
        isOutOfStock: Boolean(seller?.isOutOfStock ?? row.isOutOfStock),
        // `avail` reads 0 on in-stock rows, so it isn't trustworthy enough to cap quantities
        available: null,
        images: images.map((img) => img.full),
        thumbs: images.map((img) => img.thumb),
        attributes: variationSpecs(row.variationAttributes),
        option: primaryOption(row.variationAttributes),
      },
    ];
  });

  if (variants.length === 0) throw new ApiError('This product is not available right now.');

  const defaultIndex = Math.max(
    0,
    variants.findIndex((v) => v.id === routeId),
  );

  return {
    id: routeId,
    name: base.product,
    brand: base.brandName?.trim() || null,
    // productRating is 0 (not absent) when unrated, so fall through on falsy
    rating: Number(base.productRating) || Number(base.rating) || variants[defaultIndex]?.rating || 0,
    reviewCount: Number(base.productTotalReviews) || 0,
    description: htmlToParagraphs(base.keyDescription),
    attributes: (data.attributes ?? [])
      .map((attr) => ({ name: attr.name, values: (attr.details ?? []).map((d) => d.name).filter(Boolean) }))
      .filter((attr) => attr.name && attr.values.length > 0),
    variants,
    defaultVariantIndex: defaultIndex,
  };
}

const toApiFilters = (filters: FilterSelection[]) =>
  filters.map((f) => ({ code: f.code, typeName: f.value }));

/* ------------------------------------------------------------------ */
/*  shared, cached lookups                                             */
/* ------------------------------------------------------------------ */

// Several screens want these on first paint, so each is fetched once and shared.
// A failed request is forgotten (so the next call retries), and `{ fresh: true }`
// (pull-to-refresh) replaces it with a new request.
let filtersRequest: Promise<ApiFilters | null> | null = null;
/** Page 1 of the brands: Home, Search and the Brands tab all start with it. */
let firstBrandPage: Promise<BrandPage> | null = null;
/** Brands looked up by name (`useBrand`) that weren't on the first page. */
const brandLookups = new Map<string, Promise<Brand | null>>();

/**
 * Brands per page: the server's largest, so the first page (all launch
 * needs) is one request and the Brands tab rarely needs another.
 */
const BRAND_PAGE_SIZE = 100;

/** One page of the brands that have products to show, A–Z (the server sorts them). */
async function requestBrandPage(
  page: number,
  searchText = '',
  signal?: AbortSignal,
  pageSize = BRAND_PAGE_SIZE,
): Promise<BrandPage> {
  const data = await post<ApiMarketplaceBrandPage>(
    ENDPOINTS.MARKETPLACE.BRANDS,
    { pageNo: page, pageSize, searchText, onlyWithProducts: true },
    { signal },
    // an empty store or a page past the end may answer "no records" rather than an empty list
    { accept: [101, 102] },
  );
  const items: Brand[] = [];
  for (const item of data?.items ?? []) {
    const name = (item?.name ?? '').trim();
    if (!name) continue;
    items.push({
      name,
      image: resolveImageUrl(item.websiteImage || item.logoUrl),
      thumb: thumbnailUrl(item.websiteImageThumb, item.websiteImage || item.logoUrl),
      productCount: Number(item.productCount) || 0,
    });
  }
  return {
    items: dedupeBy(items, (b) => b.name),
    hasMore: Boolean(data?.hasMore),
    totalCount: typeof data?.totalCount === 'number' ? data.totalCount : null,
  };
}

function loadFirstBrandPage(fresh = false) {
  if (fresh || !firstBrandPage) {
    const request = requestBrandPage(1).catch((err) => {
      // only forget it if a newer request hasn't replaced it meanwhile
      if (firstBrandPage === request) firstBrandPage = null;
      throw err;
    });
    firstBrandPage = request;
    if (fresh) brandLookups.clear();
  }
  return firstBrandPage;
}

function loadFilters(fresh = false) {
  if (fresh || !filtersRequest) {
    const request: Promise<ApiFilters | null> = get<ApiFilters>(ENDPOINTS.CUSTOMER.FILTERS)
      .then((data) => (Array.isArray(data?.headers) ? data : null))
      .catch((err) => {
        // only forget it if a newer request hasn't replaced it meanwhile
        if (filtersRequest === request) filtersRequest = null;
        throw err;
      });
    filtersRequest = request;
  }
  return filtersRequest;
}

/* ------------------------------------------------------------------ */
/*  category tree (categories/roots, /children, /path)                  */
/* ------------------------------------------------------------------ */

/** Top-level page size: enough to fill a screen of tiles. */
const ROOT_PAGE_SIZE = 30;
/** Sub-category page size, for the category page's rail. */
const CHILD_PAGE_SIZE = 50;
/** Categories, and brands, shown for a search. */
const SEARCH_MATCHES = 5;
/** Products suggested while typing. */
const PRODUCT_SUGGESTIONS = 8;
/** Sub-categories previewed under each item (images for image-less groups, third-level chips). */
const CHILD_PREVIEW = 20;
/** Pages are kept this long; the server clears its own cache when categories change. */
const CATEGORY_TTL_MS = 5 * 60 * 1000;

function toCategory(raw: ApiWebCategory): Category {
  const children = (raw.children ?? []).filter((c) => c?.categoryId && c.name?.trim()).map(toCategory);
  const own = thumbnailUrl(raw.imageThumb, raw.imageUrl || raw.websiteImage || raw.logoImage);
  return {
    code: raw.categoryId,
    name: raw.name.trim(),
    // a group without its own picture borrows its first sub-category's, so tiles aren't blank
    image: own ?? children.find((c) => c.image)?.image ?? null,
    parentId: raw.parentId ?? null,
    childCount: typeof raw.childCount === 'number' ? raw.childCount : undefined,
    children,
  };
}

const categoryUrl = (parentId: string | null) =>
  parentId ? `${ENDPOINTS.CUSTOMER.CATEGORIES}/${encodeURIComponent(parentId)}/children` : `${ENDPOINTS.CUSTOMER.CATEGORIES}/roots`;

type CachedPage = { at: number; request: Promise<{ page: CategoryPage; nextCursor: string | null }> };
const pageCache = new Map<string, CachedPage>();
/** Per list: the cursor that fetches each page (`chain[n - 1]` fetches page n; page 1's is ''). */
const cursorChains = new Map<string, string[]>();

/**
 * The API pages by cursor, while the app's lists count pages 1, 2, 3…; the
 * cursor each page returns is remembered so the next page can be asked for.
 */
async function fetchCategoryPage(parentId: string | null, page: number, fresh: boolean, signal?: AbortSignal): Promise<CategoryPage> {
  const pageSize = parentId ? CHILD_PAGE_SIZE : ROOT_PAGE_SIZE;
  const listKey = `${parentId ?? 'root'}|${pageSize}`;
  if (fresh && page === 1) {
    cursorChains.delete(listKey);
    for (const key of pageCache.keys()) if (key.startsWith(`${listKey}|`)) pageCache.delete(key);
  }
  const chain = cursorChains.get(listKey) ?? [''];
  cursorChains.set(listKey, chain);

  // normally the previous page was just read; if not, read forward to it
  while (chain.length < page) {
    const before = chain.length;
    await fetchCategoryPage(parentId, before, false, signal);
    // that page had no next cursor: there is no page `page`
    if (chain.length === before) return { items: [], hasMore: false, totalCount: null };
  }
  const cursor = chain[page - 1];

  const cacheKey = `${listKey}|${cursor}`;
  const cached = pageCache.get(cacheKey);
  let entry = cached && Date.now() - cached.at < CATEGORY_TTL_MS ? cached : null;
  if (!entry) {
    const request = get<ApiWebCategoryPage | null>(
      categoryUrl(parentId),
      // not tied to one screen's signal: the result is cached and shared
      { params: { pageSize, depth: 1, childLimit: CHILD_PREVIEW, ...(cursor ? { cursor } : {}) } },
      // 101: no sub-categories (a bottom-level category) — an empty page, not an error
      { accept: [101] },
    ).then((data) => ({
      page: {
        items: (data?.items ?? []).filter((c) => c?.categoryId && c.name?.trim()).map(toCategory),
        hasMore: Boolean(data?.hasMore && data.nextCursor),
        totalCount: typeof data?.totalCount === 'number' ? data.totalCount : null,
      },
      nextCursor: data?.hasMore ? (data.nextCursor ?? null) : null,
    }));
    entry = { at: Date.now(), request };
    pageCache.set(cacheKey, entry);
    request.catch(() => {
      if (pageCache.get(cacheKey) === entry) pageCache.delete(cacheKey);
    });
  }

  const { page: result, nextCursor } = await entry.request;
  if (signal?.aborted) throw Object.assign(new Error('Aborted'), { name: 'AbortError' });
  if (nextCursor) chain[page] = nextCursor;
  return result;
}

/** Pictures found for categories that have none of their own, by category id. */
const borrowedImages = new Map<string, string>();

/**
 * A stand-in picture for a category without one: its first sub-category's, as
 * the category tree does, or else its first product's. Gives up quickly, as
 * the search screen is waiting.
 */
async function borrowImage(category: CategoryMatch): Promise<string | null> {
  const known = borrowedImages.get(category.code);
  if (known) return known;
  const find = async () => {
    if (category.childCount) {
      const { items } = await fetchCategoryPage(category.code, 1, false);
      const image = items.find((c) => c.image)?.image;
      if (image) return image;
    }
    const products = await liveCatalog.categoryProducts(category.name, 1, []);
    return products.find((p) => p.image)?.image ?? null;
  };
  // a late answer is still kept, for the next search
  const search = find()
    .then((image) => {
      if (image) borrowedImages.set(category.code, image);
      return image;
    })
    .catch(() => null);
  return Promise.race([search, new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500))]);
}

/** Where each category sits (its ancestors), kept like the pages above. */
const pathCache = new Map<string, { at: number; request: Promise<Category[]> }>();

const dedupeBy = <T>(items: T[], key: (item: T) => string) => {
  const seen = new Set<string>();
  return items.filter((item) => {
    const k = key(item).toLowerCase();
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

/* ------------------------------------------------------------------ */
/*  service                                                            */
/* ------------------------------------------------------------------ */

export const liveCatalog: ShopService['catalog'] = {
  async categories(options) {
    const page = await fetchCategoryPage(null, 1, Boolean(options?.fresh));
    return page.items;
  },

  categoryPage(parentId, page, options) {
    return fetchCategoryPage(parentId, page, Boolean(options?.fresh), options?.signal);
  },

  async categoryPath(id, signal) {
    const cached = pathCache.get(id);
    let entry = cached && Date.now() - cached.at < CATEGORY_TTL_MS ? cached : null;
    if (!entry) {
      // not tied to one screen's signal: the result is cached and shared
      const request = get<ApiWebCategory[] | null>(`${ENDPOINTS.CUSTOMER.CATEGORIES}/${encodeURIComponent(id)}/path`)
        .then((data) => (Array.isArray(data) ? data : []).filter((c) => c?.categoryId && c.name?.trim()).map(toCategory))
        .catch((err: unknown) => {
          // 102 "Invalid category.": unknown or hidden
          if (err instanceof ApiError) throw new ApiError('This category is not available right now.');
          throw err;
        });
      entry = { at: Date.now(), request };
      pathCache.set(id, entry);
      const mine = entry;
      request.catch(() => {
        if (pathCache.get(id) === mine) pathCache.delete(id);
      });
    }
    const path = await entry.request;
    if (signal?.aborted) throw Object.assign(new Error('Aborted'), { name: 'AbortError' });
    return path;
  },

  async brands(options) {
    return (await loadFirstBrandPage(options?.fresh)).items;
  },

  async brandPage(page, options) {
    if (page > 1) return requestBrandPage(page, '', options?.signal);
    // page 1 is shared (not tied to one screen's signal)
    const first = await loadFirstBrandPage(options?.fresh);
    if (options?.signal?.aborted) throw Object.assign(new Error('Aborted'), { name: 'AbortError' });
    return first;
  },

  async brand(name) {
    const key = name.trim().toLowerCase();
    if (!key) return null;
    const match = (list: Brand[]) => list.find((b) => b.name.toLowerCase() === key) ?? null;
    // most lookups are answered by the first page, already loaded at launch
    const listed = match((await loadFirstBrandPage().catch(() => null))?.items ?? []);
    if (listed) return listed;
    let lookup = brandLookups.get(key);
    if (!lookup) {
      lookup = requestBrandPage(1, name.trim()).then((page) => match(page.items));
      brandLookups.set(key, lookup);
      const mine = lookup;
      lookup.catch(() => {
        if (brandLookups.get(key) === mine) brandLookups.delete(key);
      });
    }
    return lookup;
  },

  async filters(options): Promise<CatalogFilters> {
    const data = await loadFilters(options?.fresh);
    if (!data) return { price: null, groups: [] };
    const { minPrice, maxPrice } = data.priceDetails ?? {};
    return {
      price: Number.isFinite(minPrice) && Number.isFinite(maxPrice) ? { min: minPrice, max: maxPrice } : null,
      groups: data.headers
        // category is chosen by navigation, not as a filter
        .filter((h) => h.code?.toUpperCase() !== 'CATEGORY')
        .map((h) => ({
          code: h.code,
          name: h.name,
          options: dedupeBy((h.childs ?? []).map((c) => (c.childName ?? '').trim()), (n) => n),
        }))
        .filter((g) => g.options.length > 0),
    };
  },

  async home(signal) {
    const data = await get<ApiProductGroup[]>(ENDPOINTS.CUSTOMER.DETAILS, { signal });
    return (Array.isArray(data) ? data : [])
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((group): HomeSection => ({
        code: group.code,
        title: (group.tag ?? '').trim(),
        products: toSummaries(group.products),
      }))
      .filter((section) => section.title && section.products.length > 0);
  },

  async categoryProducts(category, page, filters, signal) {
    const data = await post<ApiProduct[]>(
      ENDPOINTS.CUSTOMER.CATEGORY_PRODUCTS,
      { category, pageNo: page, filters: toApiFilters(filters) },
      { signal },
      // past the last page this answers 102 "Invalid Request." (and 101 when
      // empty) — both mean "no more", not an error
      { accept: [101, 102] },
    );
    return toSummaries(data);
  },

  async sectionProducts(sectionCode, page, signal) {
    const data = await post<ApiProductGroup[]>(
      ENDPOINTS.CUSTOMER.TAG_PRODUCTS,
      { tagId: sectionCode, product: '', pageNo: page, filters: [] },
      { signal },
      { accept: [101] },
    );
    return toSummaries(flattenGroups(data));
  },

  async brandProducts(brand, page, filters, signal) {
    const data = await post<{ products?: ApiBrandProduct[] } | null>(
      ENDPOINTS.CUSTOMER.BRAND,
      { pageNo: page, brandName: brand, filters: toApiFilters(filters) },
      { signal },
      // a page past the end answers 102 rather than an empty list
      { accept: [101, 102] },
    );
    return (data?.products ?? [])
      .map((row) => brandRowToSummary(row, brand))
      .filter((p): p is ProductSummary => p !== null);
  },

  async search(query, page, signal) {
    const data = await get<(ApiProduct | ApiProductGroup)[]>(
      ENDPOINTS.CUSTOMER.DETAILS,
      { params: { product: query, pageNo: page }, signal },
      // same as categories: 102 past the last page
      { accept: [101, 102] },
    );
    return toSummaries(flattenGroups(data));
  },

  /** Never throws: the product results matter more than this extra. */
  async searchCategories(query, signal) {
    const searchText = query.trim();
    if (!searchText) return [];
    try {
      const data = await post<{ items?: ApiMarketplaceCategory[] | null } | null>(
        ENDPOINTS.MARKETPLACE.CATEGORIES,
        // empty categories are left out: they'd open a page with nothing on it
        { pageNo: 1, pageSize: SEARCH_MATCHES, searchText, onlyWithProducts: true },
        // product suggestions wait for this, so don't hold them up for long
        { signal, timeout: 5000 },
        { accept: [101, 102] },
      );
      const matches = (data?.items ?? [])
        .filter((c) => c?.ref && c.name?.trim())
        .map(
          (c): CategoryMatch => ({
            code: c.ref,
            name: c.name.trim(),
            image: thumbnailUrl(c.imageThumb, c.imageUrl || c.websiteImage || c.logoImage),
            parentId: c.parentId ?? null,
            childCount: typeof c.subCategoryCount === 'number' ? c.subCategoryCount : undefined,
            productCount: Number(c.productCount) || 0,
          }),
        );
      return await Promise.all(matches.map(async (c) => (c.image ? c : { ...c, image: await borrowImage(c) })));
    } catch {
      return [];
    }
  },

  /** Never throws, like searchCategories. */
  async searchBrands(query, signal) {
    const searchText = query.trim();
    if (!searchText) return [];
    try {
      return (await requestBrandPage(1, searchText, signal, SEARCH_MATCHES)).items;
    } catch {
      return [];
    }
  },

  /**
   * Never throws — typeahead failures should be silent. Uses the full search:
   * the backend's own suggestion call (`Customer/search/{text}`) sends names
   * only, no picture or price, and is slower (about 2.5 s against 1 s, Dec 2026).
   */
  async suggestions(query, signal) {
    const trimmed = query.trim();
    if (!trimmed) return [];
    try {
      return (await liveCatalog.search(trimmed, 1, signal)).slice(0, PRODUCT_SUGGESTIONS);
    } catch {
      return [];
    }
  },

  async product(id, signal) {
    try {
      const data = await get<ApiProductDetail>(`${ENDPOINTS.CUSTOMER.PRODUCT}/${encodeURIComponent(id)}`, { signal });
      if (!data?.product) throw new ApiError('Product not found.');
      return toDetail(data, id);
    } catch (err) {
      // an unknown code answers with a raw server exception (or HTTP 500)
      if (isCancel(err)) throw err;
      if (err instanceof ApiError || (isAxiosError(err) && (err.response?.status ?? 0) >= 400)) {
        throw new ApiError('This product is not available right now.');
      }
      throw err;
    }
  },
};
