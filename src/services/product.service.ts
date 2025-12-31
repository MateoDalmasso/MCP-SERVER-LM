import { graphqlClient, buildImageUrl } from "../graphql/client.js";
import {
  GET_CLOTH_BY_NAME,
  GET_CLOTHS,
  GET_COLOR_BY_NAME,
  GET_LINE_BY_NAME,
  GET_LINES,
  GET_PRODUCT_BY_CODE,
  GET_PRODUCT_BY_ID,
  GET_PRODUCT_STOCK,
  GET_SIZE_BY_NAME,
  SEARCH_PRODUCTS,
  GET_PRODUCTS_BY_CATEGORY,
  GET_PRODUCTS_BY_LINE,
  GET_PRODUCTS_BY_SEASON,
  GET_PRODUCTS_ON_SALE,
  GET_NEW_ARRIVALS,
} from "../graphql/queries/products.js";
import type {
  Color,
  Product,
  ProductClothEntity,
  ProductLineEntity,
  ProductSearchParams,
  Size,
  StockItem,
  StrapiEntity,
} from "../types/index.js";

interface ProductAttributes {
  title: string;
  slug?: string;
  code: number;
  price: number;
  details?: string;
  discount?: number;
  discount_type?: "porcentaje" | "precio";
  start_discount?: string;
  end_discount?: string;
  active: boolean;
  visible: boolean;
  sold_out: boolean;
  discontinuous?: boolean;
  deleted?: boolean;
  updatedAt?: string;
  images?: { data: Array<{ id: string; attributes: { url: string } }> };
  categories?: {
    data: Array<{ id: string; attributes: { name: string; slug: string } }>;
  };
  line?: {
    data: { id: string; attributes: { name: string; slug: string } } | null;
  };
  cloth?: {
    data: { id: string; attributes: { name: string; slug: string } } | null;
  };
  sizes?: { data: Array<{ id: string; attributes: { name: string } }> };
  colors?: {
    data: Array<{ id: string; attributes: { name: string; class?: string } }>;
  };
}

interface LineAttributes {
  name: string;
  slug: string;
  active: boolean;
}

interface ClothAttributes {
  name: string;
  slug: string;
  active: boolean;
}

interface LinesResponse {
  lines?: { data: Array<StrapiEntity<LineAttributes>> };
}

interface ClothsResponse {
  cloths?: { data: Array<StrapiEntity<ClothAttributes>> };
}

interface QuantityProductAttributes {
  quantity_showroom: number;
  quantity_store_1: number;
  color?: {
    data: { id: string; attributes: { name: string; class?: string } } | null;
  };
  size?: { data: { id: string; attributes: { name: string } } | null };
}

interface ProductsResponse {
  products?: { data: Array<StrapiEntity<ProductAttributes>> };
}

interface ProductResponse {
  product?: { data: StrapiEntity<ProductAttributes> | null };
}

interface QuantityProductsResponse {
  quantityProducts?: { data: Array<StrapiEntity<QuantityProductAttributes>> };
}

interface ColorsResponse {
  colors?: {
    data: Array<{ id: string; attributes: { name: string; class?: string } }>;
  };
}

interface SizesResponse {
  sizes?: { data: Array<{ id: string; attributes: { name: string } }> };
}

/**
 * Extract product data from Strapi GraphQL response format
 */
function extractProductData(
  data: StrapiEntity<ProductAttributes> | null
): Product | null {
  if (!data) return null;

  const attrs = data.attributes;
  return {
    id: data.id,
    title: attrs.title,
    slug: attrs.slug,
    code: attrs.code,
    price: attrs.price,
    details: attrs.details,
    discount: attrs.discount,
    discount_type: attrs.discount_type,
    start_discount: attrs.start_discount,
    end_discount: attrs.end_discount,
    active: attrs.active,
    visible: attrs.visible,
    sold_out: attrs.sold_out,
    discontinuous: attrs.discontinuous,
    deleted: attrs.deleted,
    updatedAt: attrs.updatedAt,
    images:
      attrs.images?.data?.map((img) => ({
        id: img.id,
        url: buildImageUrl(img.attributes.url),
      })) || [],
    categories:
      attrs.categories?.data?.map((cat) => ({
        id: cat.id,
        name: cat.attributes.name,
        slug: cat.attributes.slug,
      })) || [],
    line: attrs.line?.data
      ? {
          id: attrs.line.data.id,
          name: attrs.line.data.attributes.name,
          slug: attrs.line.data.attributes.slug,
        }
      : null,
    cloth: attrs.cloth?.data
      ? {
          id: attrs.cloth.data.id,
          name: attrs.cloth.data.attributes.name,
          slug: attrs.cloth.data.attributes.slug,
        }
      : null,
    sizes:
      attrs.sizes?.data?.map((s) => ({
        id: s.id,
        name: s.attributes.name,
      })) || [],
    colors:
      attrs.colors?.data?.map((c) => ({
        id: c.id,
        name: c.attributes.name,
        class: c.attributes.class,
      })) || [],
  };
}

export const ProductService = {
  /**
   * Get all available product lines
   */
  async getLines(): Promise<ProductLineEntity[]> {
    const data = await graphqlClient.query<LinesResponse>(GET_LINES, {});
    return (
      data.lines?.data?.map((l) => ({
        id: l.id,
        name: l.attributes.name,
        slug: l.attributes.slug,
        active: l.attributes.active,
      })) || []
    );
  },

  /**
   * Find a line by name
   */
  async getLineByName(name: string): Promise<ProductLineEntity | null> {
    const data = await graphqlClient.query<LinesResponse>(GET_LINE_BY_NAME, {
      name,
    });
    const line = data.lines?.data?.[0];
    if (!line) return null;
    return {
      id: line.id,
      name: line.attributes.name,
      slug: line.attributes.slug,
      active: line.attributes.active,
    };
  },

  /**
   * Get all available cloth/fabric types
   */
  async getCloths(): Promise<ProductClothEntity[]> {
    const data = await graphqlClient.query<ClothsResponse>(GET_CLOTHS, {});
    return (
      data.cloths?.data?.map((c) => ({
        id: c.id,
        name: c.attributes.name,
        slug: c.attributes.slug,
        active: c.attributes.active,
      })) || []
    );
  },

  /**
   * Find a cloth/fabric by name
   */
  async getClothByName(name: string): Promise<ProductClothEntity | null> {
    const data = await graphqlClient.query<ClothsResponse>(GET_CLOTH_BY_NAME, {
      name,
    });
    const cloth = data.cloths?.data?.[0];
    if (!cloth) return null;
    return {
      id: cloth.id,
      name: cloth.attributes.name,
      slug: cloth.attributes.slug,
      active: cloth.attributes.active,
    };
  },

  /**
   * Search products by name, code, category, line or cloth
   */
  async searchProducts({
    search,
    code,
    category,
    line,
    cloth,
    limit = 10,
  }: ProductSearchParams): Promise<Product[]> {
    // Ensure limit is max 10
    const maxLimit = Math.min(limit, 10);

    // If searching by exact code
    if (code) {
      const data = await graphqlClient.query<ProductsResponse>(
        GET_PRODUCT_BY_CODE,
        {
          code: parseInt(code),
        }
      );
      return (
        (data.products?.data
          ?.map(extractProductData)
          .filter(Boolean) as Product[]) || []
      );
    }

    // Resolve line ID if provided by name
    let lineId: string | undefined;
    if (line) {
      const lineEntity = await this.getLineByName(line);
      if (lineEntity) {
        lineId = lineEntity.id;
      }
    }

    // Resolve cloth ID if provided by name
    let clothId: string | undefined;
    if (cloth) {
      const clothEntity = await this.getClothByName(cloth);
      if (clothEntity) {
        clothId = clothEntity.id;
      }
    }

    // General search with filters
    const variables: Record<string, unknown> = {
      pattern: search || "",
      pageSize: maxLimit,
      page: 1,
      active: true,
      visible: true,
      deleted: false,
    };

    // Add optional filters
    if (lineId) {
      variables.line = lineId;
    }
    if (clothId) {
      variables.cloth = clothId;
    }

    const data = await graphqlClient.query<ProductsResponse>(
      SEARCH_PRODUCTS,
      variables
    );
    return (
      (data.products?.data
        ?.map(extractProductData)
        .filter(Boolean) as Product[]) || []
    );
  },

  /**
   * Get a product by ID
   */
  async getProductById(productId: string | number): Promise<Product | null> {
    const data = await graphqlClient.query<ProductResponse>(GET_PRODUCT_BY_ID, {
      id: productId.toString(),
    });

    if (!data.product?.data) return null;

    const attrs = data.product.data.attributes;
    return {
      id: data.product.data.id,
      title: attrs.title,
      slug: attrs.slug,
      code: attrs.code,
      price: attrs.price,
      discount: attrs.discount,
      discount_type: attrs.discount_type,
      start_discount: attrs.start_discount,
      end_discount: attrs.end_discount,
      active: attrs.active,
      visible: attrs.visible,
      sold_out: attrs.sold_out,
      images:
        attrs.images?.data?.map((img) => ({
          id: img.id,
          url: buildImageUrl(img.attributes.url),
        })) || [],
      sizes:
        attrs.sizes?.data?.map((s) => ({
          id: s.id,
          name: s.attributes.name,
        })) || [],
      colors:
        attrs.colors?.data?.map((c) => ({
          id: c.id,
          name: c.attributes.name,
          class: c.attributes.class,
        })) || [],
    };
  },

  /**
   * Get product stock with product details
   */
  async getStock(
    productId: string | number,
    colorName?: string,
    sizeName?: string
  ): Promise<{
    stock: StockItem[];
    product: Product | null;
  }> {
    // Get stock data
    const data = await graphqlClient.query<QuantityProductsResponse>(
      GET_PRODUCT_STOCK,
      {
        productId: productId.toString(),
      }
    );

    let stock: StockItem[] =
      data.quantityProducts?.data?.map((qp) => ({
        id: qp.id,
        quantity_showroom: qp.attributes.quantity_showroom,
        quantity_store_1: qp.attributes.quantity_store_1,
        color_id: qp.attributes.color?.data?.id,
        color_name: qp.attributes.color?.data?.attributes?.name,
        size_id: qp.attributes.size?.data?.id,
        size_name: qp.attributes.size?.data?.attributes?.name,
      })) || [];

    // Filter by color if specified
    if (colorName) {
      stock = stock.filter(
        (s) => s.color_name?.toLowerCase() === colorName.toLowerCase()
      );
    }

    // Filter by size if specified
    if (sizeName) {
      stock = stock.filter((s) => s.size_name === sizeName);
    }

    // Get product details including images
    const product = await this.getProductById(productId);

    return { stock, product };
  },

  /**
   * Get current product price (considering discounts)
   */
  async getCurrentPrice(productId: string | number): Promise<number | null> {
    const product = await this.getProductById(productId);

    if (!product) return null;

    let price = product.price;

    if (product.discount && product.discount_type) {
      const now = new Date();

      // Check if discount is active
      const startOk =
        !product.start_discount || new Date(product.start_discount) <= now;
      const endOk =
        !product.end_discount || new Date(product.end_discount) >= now;

      if (startOk && endOk) {
        if (product.discount_type === "porcentaje") {
          price = price * (1 - product.discount / 100);
        } else if (product.discount_type === "precio") {
          price = Math.max(0, price - product.discount);
        }
      }
    }

    return price;
  },

  /**
   * Find a color by name
   */
  async getColorByName(name: string): Promise<Color | null> {
    const data = await graphqlClient.query<ColorsResponse>(GET_COLOR_BY_NAME, {
      name,
    });
    const color = data.colors?.data?.[0];
    if (!color) return null;
    return {
      id: color.id,
      name: color.attributes.name,
      class: color.attributes.class,
    };
  },

  /**
   * Find a size by name
   */
  async getSizeByName(name: string): Promise<Size | null> {
    const data = await graphqlClient.query<SizesResponse>(GET_SIZE_BY_NAME, {
      name,
    });
    const size = data.sizes?.data?.[0];
    if (!size) return null;
    return {
      id: size.id,
      name: size.attributes.name,
    };
  },

  /**
   * Get products by category
   */
  async getProductsByCategory(
    categoryId: string | number,
    page: number = 1,
    pageSize: number = 10
  ): Promise<Product[]> {
    const data = await graphqlClient.query<ProductsResponse>(
      GET_PRODUCTS_BY_CATEGORY,
      {
        categoryId: categoryId.toString(),
        page,
        pageSize,
      }
    );
    return (
      (data.products?.data
        ?.map(extractProductData)
        .filter(Boolean) as Product[]) || []
    );
  },

  /**
   * Get products by line (age range)
   */
  async getProductsByLine(
    lineId: string | number,
    page: number = 1,
    pageSize: number = 10
  ): Promise<Product[]> {
    const data = await graphqlClient.query<ProductsResponse>(
      GET_PRODUCTS_BY_LINE,
      {
        lineId: lineId.toString(),
        page,
        pageSize,
      }
    );
    return (
      (data.products?.data
        ?.map(extractProductData)
        .filter(Boolean) as Product[]) || []
    );
  },

  /**
   * Get products by season
   */
  async getProductsBySeason(
    seasonId: string | number,
    page: number = 1,
    pageSize: number = 10
  ): Promise<Product[]> {
    const data = await graphqlClient.query<ProductsResponse>(
      GET_PRODUCTS_BY_SEASON,
      {
        seasonId: seasonId.toString(),
        page,
        pageSize,
      }
    );
    return (
      (data.products?.data
        ?.map(extractProductData)
        .filter(Boolean) as Product[]) || []
    );
  },

  /**
   * Get products currently on sale
   */
  async getProductsOnSale(
    page: number = 1,
    pageSize: number = 10
  ): Promise<Product[]> {
    const data = await graphqlClient.query<ProductsResponse>(
      GET_PRODUCTS_ON_SALE,
      {
        currentDate: new Date().toISOString(),
        page,
        pageSize,
      }
    );
    return (
      (data.products?.data
        ?.map(extractProductData)
        .filter(Boolean) as Product[]) || []
    );
  },

  /**
   * Get newest products (new arrivals)
   */
  async getNewArrivals(
    page: number = 1,
    pageSize: number = 10
  ): Promise<Product[]> {
    const data = await graphqlClient.query<ProductsResponse>(
      GET_NEW_ARRIVALS,
      {
        page,
        pageSize,
      }
    );
    return (
      (data.products?.data
        ?.map(extractProductData)
        .filter(Boolean) as Product[]) || []
    );
  },
};
