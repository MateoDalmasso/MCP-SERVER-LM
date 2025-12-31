import { graphqlClient } from "../graphql/client.js";
import {
  GET_PRICES_CONFIG,
  GET_BANK_ACCOUNTS,
  GET_PHYSICAL_PLACES,
  GET_PHYSICAL_PLACE_BY_KEY,
  GET_SHOP_STATE,
  GET_SOCIAL_NETWORKS,
} from "../graphql/queries/business.js";

// ============================================
// TYPES
// ============================================

export type PriceType =
  | "envio"
  | "descuento efectivo"
  | "recargo tarjeta"
  | "descuento curva"
  | "monto minimo descuento curva";

export interface PriceConfig {
  id: string;
  type: PriceType;
  amount: number;
}

export interface BankAccount {
  id: string;
  name: string;
  cuit: string;
  owner: string;
  type_account: "cbu" | "cvu";
  account: string;
  alias: string;
  active: boolean;
}

export interface PhysicalPlace {
  id: string;
  name: string;
  key: string;
  slug: string;
  address: string;
}

export interface ShopState {
  active: boolean;
}

export interface SocialNetwork {
  id: string;
  name: string;
  icon: string;
  color: string;
  link: string;
}

// ============================================
// RESPONSE INTERFACES
// ============================================

interface PricesResponse {
  prices?: {
    data: Array<{
      id: string;
      attributes: {
        type: PriceType;
        amount: number;
      };
    }>;
  };
}

interface BankAccountsResponse {
  bankAccounts?: {
    data: Array<{
      id: string;
      attributes: {
        name: string;
        cuit: string;
        owner: string;
        type_account: "cbu" | "cvu";
        account: string;
        alias: string;
        active: boolean;
      };
    }>;
  };
}

interface PhysicalPlacesResponse {
  physicalPlaces?: {
    data: Array<{
      id: string;
      attributes: {
        name: string;
        key: string;
        slug: string;
        address: string;
      };
    }>;
  };
}

interface ShopStateResponse {
  shopState?: {
    data: {
      id: string;
      attributes: {
        active: boolean;
      };
    } | null;
  };
}

interface SocialNetworksResponse {
  socialNetworks?: {
    data: Array<{
      id: string;
      attributes: {
        name: string;
        icon: string;
        color: string;
        link: string;
      };
    }>;
  };
}

// ============================================
// BUSINESS SERVICE
// ============================================

export const BusinessService = {
  /**
   * Get prices configuration (shipping, discounts, surcharges)
   */
  async getPricesConfig(): Promise<PriceConfig[]> {
    const data = await graphqlClient.query<PricesResponse>(GET_PRICES_CONFIG);

    return (
      data.prices?.data?.map((p) => ({
        id: p.id,
        type: p.attributes.type,
        amount: p.attributes.amount,
      })) || []
    );
  },

  /**
   * Get formatted prices info for customer
   */
  async getPricesInfo(): Promise<{
    shipping_cost: number | null;
    cash_discount_percent: number | null;
    card_surcharge_percent: number | null;
    curve_discount_percent: number | null;
    curve_minimum_amount: number | null;
  }> {
    const prices = await this.getPricesConfig();

    const findPrice = (type: PriceType): number | null => {
      const price = prices.find((p) => p.type === type);
      return price ? price.amount : null;
    };

    return {
      shipping_cost: findPrice("envio"),
      cash_discount_percent: findPrice("descuento efectivo"),
      card_surcharge_percent: findPrice("recargo tarjeta"),
      curve_discount_percent: findPrice("descuento curva"),
      curve_minimum_amount: findPrice("monto minimo descuento curva"),
    };
  },

  /**
   * Get active bank accounts for payments
   */
  async getBankAccounts(activeOnly: boolean = true): Promise<BankAccount[]> {
    const data = await graphqlClient.query<BankAccountsResponse>(
      GET_BANK_ACCOUNTS,
      { active: activeOnly ? true : undefined }
    );

    return (
      data.bankAccounts?.data?.map((b) => ({
        id: b.id,
        name: b.attributes.name,
        cuit: b.attributes.cuit,
        owner: b.attributes.owner,
        type_account: b.attributes.type_account,
        account: b.attributes.account,
        alias: b.attributes.alias,
        active: b.attributes.active,
      })) || []
    );
  },

  /**
   * Get all physical places (showroom, pickup points)
   */
  async getPhysicalPlaces(): Promise<PhysicalPlace[]> {
    const data = await graphqlClient.query<PhysicalPlacesResponse>(
      GET_PHYSICAL_PLACES
    );

    return (
      data.physicalPlaces?.data?.map((p) => ({
        id: p.id,
        name: p.attributes.name,
        key: p.attributes.key,
        slug: p.attributes.slug,
        address: p.attributes.address,
      })) || []
    );
  },

  /**
   * Get physical place by key
   */
  async getPhysicalPlaceByKey(key: string): Promise<PhysicalPlace | null> {
    const data = await graphqlClient.query<PhysicalPlacesResponse>(
      GET_PHYSICAL_PLACE_BY_KEY,
      { key }
    );

    const place = data.physicalPlaces?.data?.[0];
    if (!place) return null;

    return {
      id: place.id,
      name: place.attributes.name,
      key: place.attributes.key,
      slug: place.attributes.slug,
      address: place.attributes.address,
    };
  },

  /**
   * Get shop state (open/closed)
   */
  async getShopState(): Promise<ShopState> {
    const data = await graphqlClient.query<ShopStateResponse>(GET_SHOP_STATE);

    return {
      active: data.shopState?.data?.attributes?.active ?? true,
    };
  },

  /**
   * Get social networks
   */
  async getSocialNetworks(): Promise<SocialNetwork[]> {
    const data = await graphqlClient.query<SocialNetworksResponse>(
      GET_SOCIAL_NETWORKS
    );

    return (
      data.socialNetworks?.data?.map((s) => ({
        id: s.id,
        name: s.attributes.name,
        icon: s.attributes.icon,
        color: s.attributes.color,
        link: s.attributes.link,
      })) || []
    );
  },
};
