// ============================================
// PRICES CONFIGURATION QUERIES
// ============================================

export const GET_PRICES_CONFIG = `
  query GetPricesConfig {
    prices(pagination: { limit: 100 }) {
      data {
        id
        attributes {
          type
          amount
        }
      }
    }
  }
`;

// ============================================
// BANK ACCOUNTS QUERIES
// ============================================

export const GET_BANK_ACCOUNTS = `
  query GetBankAccounts($active: Boolean) {
    bankAccounts(
      filters: { active: { eq: $active } }
      pagination: { limit: 100 }
    ) {
      data {
        id
        attributes {
          name
          cuit
          owner
          type_account
          account
          alias
          active
        }
      }
    }
  }
`;

// ============================================
// PHYSICAL PLACES QUERIES
// ============================================

export const GET_PHYSICAL_PLACES = `
  query GetPhysicalPlaces {
    physicalPlaces(pagination: { limit: 100 }) {
      data {
        id
        attributes {
          name
          key
          slug
          address
        }
      }
    }
  }
`;

export const GET_PHYSICAL_PLACE_BY_KEY = `
  query GetPhysicalPlaceByKey($key: String!) {
    physicalPlaces(filters: { key: { eq: $key } }) {
      data {
        id
        attributes {
          name
          key
          slug
          address
        }
      }
    }
  }
`;

// ============================================
// SHOP STATE QUERY
// ============================================

export const GET_SHOP_STATE = `
  query GetShopState {
    shopState {
      data {
        id
        attributes {
          active
        }
      }
    }
  }
`;

// ============================================
// SOCIAL NETWORKS QUERIES
// ============================================

export const GET_SOCIAL_NETWORKS = `
  query GetSocialNetworks {
    socialNetworks(pagination: { limit: 100 }) {
      data {
        id
        attributes {
          name
          icon
          color
          link
        }
      }
    }
  }
`;
