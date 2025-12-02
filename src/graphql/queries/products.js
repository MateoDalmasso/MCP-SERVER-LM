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

/**
 * Buscar productos con filtros
 */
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

/**
 * Obtener producto por código
 */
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

/**
 * Obtener producto por ID
 */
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

/**
 * Obtener stock de un producto
 */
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

/**
 * Obtener colores disponibles
 */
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

/**
 * Obtener tallas disponibles
 */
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

/**
 * Buscar color por nombre
 */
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

/**
 * Buscar talla por nombre
 */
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
