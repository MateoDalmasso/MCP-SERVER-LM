// ============================================
// CATEGORIES QUERIES
// ============================================

export const GET_CATEGORIES = `
  query GetCategories($active: Boolean) {
    categories(
      filters: { active: { eq: $active } }
      pagination: { limit: 100 }
      sort: "name:ASC"
    ) {
      data {
        id
        attributes {
          name
          slug
          active
          parent_season
          parent {
            data {
              id
              attributes {
                name
                slug
              }
            }
          }
          children {
            data {
              id
              attributes {
                name
                slug
              }
            }
          }
        }
      }
    }
  }
`;

export const GET_CATEGORY_BY_SLUG = `
  query GetCategoryBySlug($slug: String!) {
    categories(filters: { slug: { eq: $slug } }) {
      data {
        id
        attributes {
          name
          slug
          active
          parent_season
          products {
            data {
              id
              attributes {
                title
                code
                price
                sold_out
              }
            }
          }
        }
      }
    }
  }
`;

// ============================================
// LINES QUERIES
// ============================================

export const GET_LINES = `
  query GetLines($active: Boolean) {
    lines(
      filters: { active: { eq: $active } }
      pagination: { limit: 100 }
      sort: "order:ASC"
    ) {
      data {
        id
        attributes {
          name
          slug
          description
          order
          active
          sizes {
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
  }
`;

export const GET_LINE_BY_SLUG = `
  query GetLineBySlug($slug: String!) {
    lines(filters: { slug: { eq: $slug } }) {
      data {
        id
        attributes {
          name
          slug
          description
          active
          sizes {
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
  }
`;

// ============================================
// COLORS AND SIZES QUERIES
// ============================================

export const GET_ALL_COLORS = `
  query GetAllColors {
    colors(pagination: { limit: 100 }, sort: "name:ASC") {
      data {
        id
        attributes {
          name
          class
          border
        }
      }
    }
  }
`;

export const GET_ALL_SIZES = `
  query GetAllSizes {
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

export const GET_PRODUCT_COLORS_AND_SIZES = `
  query GetProductColorsAndSizes($productId: ID!) {
    product(id: $productId) {
      data {
        id
        attributes {
          title
          colors {
            data {
              id
              attributes {
                name
                class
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
        }
      }
    }
  }
`;

// ============================================
// SEASONS QUERIES
// ============================================

export const GET_SEASONS = `
  query GetSeasons($active: Boolean) {
    seasons(
      filters: { active: { eq: $active } }
      pagination: { limit: 100 }
    ) {
      data {
        id
        attributes {
          name
          slug
          active
          parent
        }
      }
    }
  }
`;

// ============================================
// SIZE CHART QUERY (Get sizes by line)
// ============================================

export const GET_SIZE_CHART_BY_LINE = `
  query GetSizeChartByLine($lineId: ID!) {
    line(id: $lineId) {
      data {
        id
        attributes {
          name
          description
          sizes {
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
  }
`;
