/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as crons from "../crons.js";
import type * as devCleanup from "../devCleanup.js";
import type * as http from "../http.js";
import type * as lib_crops from "../lib/crops.js";
import type * as lib_photoCheck from "../lib/photoCheck.js";
import type * as lib_pricing from "../lib/pricing.js";
import type * as lib_villages from "../lib/villages.js";
import type * as lots from "../lots.js";
import type * as mandis from "../mandis.js";
import type * as prices from "../prices.js";
import type * as produce from "../produce.js";
import type * as seed from "../seed.js";
import type * as seedDemo from "../seedDemo.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  crons: typeof crons;
  devCleanup: typeof devCleanup;
  http: typeof http;
  "lib/crops": typeof lib_crops;
  "lib/photoCheck": typeof lib_photoCheck;
  "lib/pricing": typeof lib_pricing;
  "lib/villages": typeof lib_villages;
  lots: typeof lots;
  mandis: typeof mandis;
  prices: typeof prices;
  produce: typeof produce;
  seed: typeof seed;
  seedDemo: typeof seedDemo;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
