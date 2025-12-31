// ============================================
// FRAGMENTS
// ============================================

export const PRODUCT_FRAGMENT = `
  fragment productFragment on ProductEntityResponseCollection {
    data {
      id
      attributes {
        title
        slug
        details
        code
        price
        active
        discontinuous
        sold_out
        visible
        discount
        discount_type
        deleted
        start_discount
        end_discount
        updatedAt
        images {
          data {
            id
            attributes {
              url
            }
          }
        }
        categories {
          data {
            id
            attributes {
              name
              slug
            }
          }
        }
        line {
          data {
            id
            attributes {
              name
              slug
            }
          }
        }
        sizes {
          data {
            id
            attributes {
              name
            }
          }
        }
        colors {
          data {
            id
            attributes {
              name
              class
            }
          }
        }
      }
    }
  }
`;

export const QUANTITY_PRODUCT_FRAGMENT = `
  fragment quantityProductFragment on QuantityProductEntityResponseCollection {
    data {
      id
      attributes {
        quantity_showroom
        quantity_store_1
        color {
          data {
            id
            attributes {
              name
              class
            }
          }
        }
        size {
          data {
            id
            attributes {
              name
            }
          }
        }
      }
    }
  }
`;

// ============================================
// QUERIES
// ============================================

export const SEARCH_PRODUCTS = `
  query SearchProducts(
    $pattern: String
    $pageSize: Int!
    $page: Int!
    $active: Boolean
    $visible: Boolean
    $deleted: Boolean
    $categories: [ID]
    $line: ID
  ) {
    products(
      filters: {
        search_input: { contains: $pattern }
        active: { eq: $active }
        visible: { eq: $visible }
        deleted: { eq: $deleted }
        categories: { id: { in: $categories } }
        line: { id: { eq: $line } }
      }
      sort: "updatedAt:desc"
      pagination: { pageSize: $pageSize, page: $page }
    ) {
      ...productFragment
    }
  }
  ${PRODUCT_FRAGMENT}
`;

export const GET_PRODUCT_BY_CODE = `
  query GetProductByCode($code: Long!) {
    products(
      filters: { code: { eq: $code }, deleted: { eq: false } }
      pagination: { limit: 1 }
    ) {
      ...productFragment
    }
  }
  ${PRODUCT_FRAGMENT}
`;

export const GET_PRODUCT_BY_ID = `
  query GetProductById($id: ID!) {
    product(id: $id) {
      data {
        id
        attributes {
          title
          slug
          code
          price
          discount
          discount_type
          start_discount
          end_discount
          active
          visible
          sold_out
          sizes {
            data {
              id
              attributes {
                name
              }
            }
          }
          colors {
            data {
              id
              attributes {
                name
                class
              }
            }
          }
        }
      }
    }
  }
`;

export const GET_PRODUCT_STOCK = `
  query GetProductStock($productId: ID!) {
    quantityProducts(
      filters: { product: { id: { eq: $productId } } }
      pagination: { limit: 1000 }
    ) {
      ...quantityProductFragment
    }
  }
  ${QUANTITY_PRODUCT_FRAGMENT}
`;

export const GET_COLORS = `
  query GetColors {
    colors(pagination: { limit: 100 }) {
      data {
        id
        attributes {
          name
          class
        }
      }
    }
  }
`;

export const GET_SIZES = `
  query GetSizes {
    sizes(pagination: { limit: 100 }) {
      data {
        id
        attributes {
          name
        }
      }
    }
  }
`;

export const GET_COLOR_BY_NAME = `
  query GetColorByName($name: String!) {
    colors(
      filters: { name: { containsi: $name } }
      pagination: { limit: 5 }
    ) {
      data {
        id
        attributes {
          name
          class
        }
      }
    }
  }
`;

export const GET_SIZE_BY_NAME = `
  query GetSizeByName($name: String!) {
    sizes(
      filters: { name: { eq: $name } }
      pagination: { limit: 5 }
    ) {
      data {
        id
        attributes {
          name
        }
      }
    }
  }
`;

// ============================================
// FILTERED PRODUCT QUERIES
// ============================================

export const GET_PRODUCTS_BY_CATEGORY = `
  query GetProductsByCategory($categoryId: ID!, $pageSize: Int!, $page: Int!) {
    products(
      filters: {
        categories: { id: { eq: $categoryId } }
        active: { eq: true }
        visible: { eq: true }
        deleted: { eq: false }
      }
      sort: "updatedAt:desc"
      pagination: { pageSize: $pageSize, page: $page }
    ) {
      ...productFragment
    }
  }
  ${PRODUCT_FRAGMENT}
`;

export const GET_PRODUCTS_BY_LINE = `
  query GetProductsByLine($lineId: ID!, $pageSize: Int!, $page: Int!) {
    products(
      filters: {
        line: { id: { eq: $lineId } }
        active: { eq: true }
        visible: { eq: true }
        deleted: { eq: false }
      }
      sort: "updatedAt:desc"
      pagination: { pageSize: $pageSize, page: $page }
    ) {
      ...productFragment
    }
  }
  ${PRODUCT_FRAGMENT}
`;

export const GET_PRODUCTS_BY_SEASON = `
  query GetProductsBySeason($seasonId: ID!, $pageSize: Int!, $page: Int!) {
    products(
      filters: {
        season: { id: { eq: $seasonId } }
        active: { eq: true }
        visible: { eq: true }
        deleted: { eq: false }
      }
      sort: "updatedAt:desc"
      pagination: { pageSize: $pageSize, page: $page }
    ) {
      ...productFragment
    }
  }
  ${PRODUCT_FRAGMENT}
`;

export const GET_PRODUCTS_ON_SALE = `
  query GetProductsOnSale($currentDate: DateTime!, $pageSize: Int!, $page: Int!) {
    products(
      filters: {
        discount: { gt: 0 }
        start_discount: { lte: $currentDate }
        end_discount: { gte: $currentDate }
        active: { eq: true }
        visible: { eq: true }
        deleted: { eq: false }
      }
      sort: "discount:desc"
      pagination: { pageSize: $pageSize, page: $page }
    ) {
      ...productFragment
    }
  }
  ${PRODUCT_FRAGMENT}
`;

export const GET_NEW_ARRIVALS = `
  query GetNewArrivals($pageSize: Int!, $page: Int!) {
    products(
      filters: {
        active: { eq: true }
        visible: { eq: true }
        deleted: { eq: false }
      }
      sort: "createdAt:desc"
      pagination: { pageSize: $pageSize, page: $page }
    ) {
      ...productFragment
    }
  }
  ${PRODUCT_FRAGMENT}
`;

// ============================================
// LINES AND CLOTHS QUERIES
// ============================================

export const GET_LINES = `
  query GetLines {
    lines(
      filters: { active: { eq: true } }
      pagination: { limit: 100 }
      sort: "order:ASC"
    ) {
      data {
        id
        attributes {
          name
          slug
          active
        }
      }
    }
  }
`;

export const GET_LINE_BY_NAME = `
  query GetLineByName($name: String!) {
    lines(
      filters: { name: { containsi: $name }, active: { eq: true } }
      pagination: { limit: 1 }
    ) {
      data {
        id
        attributes {
          name
          slug
          active
        }
      }
    }
  }
`;

export const GET_CLOTHS = `
  query GetCloths {
    cloths(
      filters: { active: { eq: true } }
      pagination: { limit: 100 }
    ) {
      data {
        id
        attributes {
          name
          slug
          active
        }
      }
    }
  }
`;

export const GET_CLOTH_BY_NAME = `
  query GetClothByName($name: String!) {
    cloths(
      filters: { name: { containsi: $name }, active: { eq: true } }
      pagination: { limit: 1 }
    ) {
      data {
        id
        attributes {
          name
          slug
          active
        }
      }
    }
  }
`;
