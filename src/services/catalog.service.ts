import { graphqlClient } from "../graphql/client.js";
import {
  GET_CATEGORIES,
  GET_CATEGORY_BY_SLUG,
  GET_LINES,
  GET_LINE_BY_SLUG,
  GET_ALL_COLORS,
  GET_ALL_SIZES,
  GET_PRODUCT_COLORS_AND_SIZES,
  GET_SEASONS,
  GET_SIZE_CHART_BY_LINE,
} from "../graphql/queries/catalog.js";
import type { Color, Size } from "../types/index.js";

// ============================================
// TYPES
// ============================================

export interface Category {
  id: string;
  name: string;
  slug: string;
  active: boolean;
  parent_season?: "Invierno" | "Verano" | "Ambas";
  parent?: { id: string; name: string; slug: string } | null;
  children?: Array<{ id: string; name: string; slug: string }>;
}

export interface Line {
  id: string;
  name: string;
  slug: string;
  description?: string;
  order: number;
  active: boolean;
  sizes?: Array<{ id: string; name: string }>;
}

export interface Season {
  id: string;
  name: string;
  slug: string;
  active: boolean;
  parent: "Invierno" | "Verano";
}

// ============================================
// RESPONSE INTERFACES
// ============================================

interface CategoriesResponse {
  categories?: {
    data: Array<{
      id: string;
      attributes: {
        name: string;
        slug: string;
        active: boolean;
        parent_season?: "Invierno" | "Verano" | "Ambas";
        parent?: {
          data: { id: string; attributes: { name: string; slug: string } } | null;
        };
        children?: {
          data: Array<{ id: string; attributes: { name: string; slug: string } }>;
        };
      };
    }>;
  };
}

interface LinesResponse {
  lines?: {
    data: Array<{
      id: string;
      attributes: {
        name: string;
        slug: string;
        description?: string;
        order: number;
        active: boolean;
        sizes?: {
          data: Array<{ id: string; attributes: { name: string } }>;
        };
      };
    }>;
  };
}

interface ColorsResponse {
  colors?: {
    data: Array<{
      id: string;
      attributes: { name: string; class?: string; border?: string };
    }>;
  };
}

interface SizesResponse {
  sizes?: {
    data: Array<{ id: string; attributes: { name: string } }>;
  };
}

interface ProductColorsAndSizesResponse {
  product?: {
    data: {
      id: string;
      attributes: {
        title: string;
        colors?: {
          data: Array<{ id: string; attributes: { name: string; class?: string } }>;
        };
        sizes?: {
          data: Array<{ id: string; attributes: { name: string } }>;
        };
      };
    } | null;
  };
}

interface SeasonsResponse {
  seasons?: {
    data: Array<{
      id: string;
      attributes: {
        name: string;
        slug: string;
        active: boolean;
        parent: "Invierno" | "Verano";
      };
    }>;
  };
}

// ============================================
// CATALOG SERVICE
// ============================================

export const CatalogService = {
  /**
   * Get all categories
   */
  async getCategories(activeOnly: boolean = true): Promise<Category[]> {
    const data = await graphqlClient.query<CategoriesResponse>(GET_CATEGORIES, {
      active: activeOnly ? true : undefined,
    });

    return (
      data.categories?.data?.map((cat) => ({
        id: cat.id,
        name: cat.attributes.name,
        slug: cat.attributes.slug,
        active: cat.attributes.active,
        parent_season: cat.attributes.parent_season,
        parent: cat.attributes.parent?.data
          ? {
              id: cat.attributes.parent.data.id,
              name: cat.attributes.parent.data.attributes.name,
              slug: cat.attributes.parent.data.attributes.slug,
            }
          : null,
        children:
          cat.attributes.children?.data?.map((child) => ({
            id: child.id,
            name: child.attributes.name,
            slug: child.attributes.slug,
          })) || [],
      })) || []
    );
  },

  /**
   * Get category by slug
   */
  async getCategoryBySlug(slug: string): Promise<Category | null> {
    const data = await graphqlClient.query<CategoriesResponse>(
      GET_CATEGORY_BY_SLUG,
      { slug }
    );

    const cat = data.categories?.data?.[0];
    if (!cat) return null;

    return {
      id: cat.id,
      name: cat.attributes.name,
      slug: cat.attributes.slug,
      active: cat.attributes.active,
      parent_season: cat.attributes.parent_season,
    };
  },

  /**
   * Get all product lines
   */
  async getLines(activeOnly: boolean = true): Promise<Line[]> {
    const data = await graphqlClient.query<LinesResponse>(GET_LINES, {
      active: activeOnly ? true : undefined,
    });

    return (
      data.lines?.data?.map((line) => ({
        id: line.id,
        name: line.attributes.name,
        slug: line.attributes.slug,
        description: line.attributes.description,
        order: line.attributes.order,
        active: line.attributes.active,
        sizes:
          line.attributes.sizes?.data?.map((s) => ({
            id: s.id,
            name: s.attributes.name,
          })) || [],
      })) || []
    );
  },

  /**
   * Get line by slug
   */
  async getLineBySlug(slug: string): Promise<Line | null> {
    const data = await graphqlClient.query<LinesResponse>(GET_LINE_BY_SLUG, {
      slug,
    });

    const line = data.lines?.data?.[0];
    if (!line) return null;

    return {
      id: line.id,
      name: line.attributes.name,
      slug: line.attributes.slug,
      description: line.attributes.description,
      order: line.attributes.order,
      active: line.attributes.active,
      sizes:
        line.attributes.sizes?.data?.map((s) => ({
          id: s.id,
          name: s.attributes.name,
        })) || [],
    };
  },

  /**
   * Get all colors
   */
  async getAllColors(): Promise<Color[]> {
    const data = await graphqlClient.query<ColorsResponse>(GET_ALL_COLORS);

    return (
      data.colors?.data?.map((c) => ({
        id: c.id,
        name: c.attributes.name,
        class: c.attributes.class,
      })) || []
    );
  },

  /**
   * Get all sizes
   */
  async getAllSizes(): Promise<Size[]> {
    const data = await graphqlClient.query<SizesResponse>(GET_ALL_SIZES);

    return (
      data.sizes?.data?.map((s) => ({
        id: s.id,
        name: s.attributes.name,
      })) || []
    );
  },

  /**
   * Get colors and sizes for a specific product
   */
  async getProductColorsAndSizes(
    productId: string | number
  ): Promise<{ colors: Color[]; sizes: Size[] } | null> {
    const data = await graphqlClient.query<ProductColorsAndSizesResponse>(
      GET_PRODUCT_COLORS_AND_SIZES,
      { productId: productId.toString() }
    );

    if (!data.product?.data) return null;

    const attrs = data.product.data.attributes;

    return {
      colors:
        attrs.colors?.data?.map((c) => ({
          id: c.id,
          name: c.attributes.name,
          class: c.attributes.class,
        })) || [],
      sizes:
        attrs.sizes?.data?.map((s) => ({
          id: s.id,
          name: s.attributes.name,
        })) || [],
    };
  },

  /**
   * Get all seasons
   */
  async getSeasons(activeOnly: boolean = true): Promise<Season[]> {
    const data = await graphqlClient.query<SeasonsResponse>(GET_SEASONS, {
      active: activeOnly ? true : undefined,
    });

    return (
      data.seasons?.data?.map((s) => ({
        id: s.id,
        name: s.attributes.name,
        slug: s.attributes.slug,
        active: s.attributes.active,
        parent: s.attributes.parent,
      })) || []
    );
  },

  /**
   * Get size chart by line - Returns available sizes for a specific line (age group)
   * Useful for customers to know what sizes are available for their child's age
   */
  async getSizeChartByLine(
    lineId: string | number
  ): Promise<{
    line: { id: string; name: string; description?: string };
    sizes: Array<{ id: string; name: string }>;
  } | null> {
    interface SizeChartResponse {
      line: {
        data: {
          id: string;
          attributes: {
            name: string;
            description?: string;
            sizes?: {
              data: Array<{
                id: string;
                attributes: { name: string };
              }>;
            };
          };
        } | null;
      };
    }

    const data = await graphqlClient.query<SizeChartResponse>(
      GET_SIZE_CHART_BY_LINE,
      { lineId: lineId.toString() }
    );

    if (!data.line?.data) return null;

    const attrs = data.line.data.attributes;

    return {
      line: {
        id: data.line.data.id,
        name: attrs.name,
        description: attrs.description,
      },
      sizes:
        attrs.sizes?.data?.map((s) => ({
          id: s.id,
          name: s.attributes.name,
        })) || [],
    };
  },
};
