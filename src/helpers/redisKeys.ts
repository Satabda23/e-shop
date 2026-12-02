export const REDIS_PREFIX = {
  OTP: "otp",
  SESSION: "session",
  RATE_LIMIT: "rate",
  CACHE: "cache",
};

export const OTP_REQUEST_LIMIT = 5; // Max 5 OTP requests per hour
export const OTP_VERIFY_LIMIT = 5; // Max 5 failed OTP attempts before lockout
export const OTP_WINDOW = 60 * 60; // 1 hour rate-limit window (in seconds)
export const OTP_TTL = 5 * 60; // 5 minutes OTP expiration (in seconds)
export const REFRESH_TOKEN_TTL = 7 * 24 * 60 * 60;

export const CACHE_TTL = {
  CATEGORIES: 60 * 30,
  PRODUCTS_LIST: 60 * 5,
  PRODUCT_DETAIL: 60 * 5,
};
export const RedisKey = {
  otpCode: (phone: string) => `${REDIS_PREFIX.OTP}:code:${phone}`,
  otpLimit: (phone: string) => `${REDIS_PREFIX.OTP}:limit:${phone}`,
  otpVerifyLimit: (phone: string) => `${REDIS_PREFIX.OTP}:verify:${phone}`,
  refreshSession: (userId: number | string, tokenHash: string) =>
    `${REDIS_PREFIX.SESSION}:refresh:${userId}:${tokenHash}`,
  categoryTree: () => `${REDIS_PREFIX.CACHE}:categories:tree`,
  categorySlug: (slug: string) =>
    `${REDIS_PREFIX.CACHE}:categories:slug:${slug}`,
  productsList: (queryHash: string) =>
    `${REDIS_PREFIX.CACHE}:products:list:${queryHash}`,
  productSlug: (slug: string) => `${REDIS_PREFIX.CACHE}:products:slug:${slug}`,
};
