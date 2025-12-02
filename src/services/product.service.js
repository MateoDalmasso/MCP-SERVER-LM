import { graphqlClient } from "../graphql/client.js";
import {
  GET_COLOR_BY_NAME,
  GET_PRODUCT_BY_CODE,
  GET_PRODUCT_BY_ID,
  GET_PRODUCT_STOCK,
  GET_SIZE_BY_NAME,
  SEARCH_PRODUCTS,
} from "../graphql/queries/products.js";

/**
 * Extrae los datos del producto del formato de respuesta de Strapi GraphQL
 */
function extractProductData(data) {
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
        url: img.attributes.url,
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
   * Busca productos por nombre, código o categoría
   */
  async searchProducts({ busqueda, codigo, categoria, limite = 10 }) {
    // Si se busca por código exacto
    if (codigo) {
      const data = await graphqlClient.query(GET_PRODUCT_BY_CODE, {
        code: parseInt(codigo),
      });
      const products = data.products?.data?.map(extractProductData) || [];
      return products;
    }

    // Búsqueda general
    const variables = {
      pattern: busqueda || "",
      pageSize: limite,
      page: 1,
      active: true,
      visible: true,
      deleted: false,
    };

    const data = await graphqlClient.query(SEARCH_PRODUCTS, variables);
    return data.products?.data?.map(extractProductData) || [];
  },

  /**
   * Obtiene un producto por ID
   */
  async getProductById(productId) {
    const data = await graphqlClient.query(GET_PRODUCT_BY_ID, {
      id: productId,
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
   * Consulta el stock de un producto
   */
  async getStock(productId, colorName, sizeName) {
    const data = await graphqlClient.query(GET_PRODUCT_STOCK, {
      productId,
    });

    let stock =
      data.quantityProducts?.data?.map((qp) => ({
        id: qp.id,
        quantity_showroom: qp.attributes.quantity_showroom,
        quantity_store_1: qp.attributes.quantity_store_1,
        color_id: qp.attributes.color?.data?.id,
        color_name: qp.attributes.color?.data?.attributes?.name,
        size_id: qp.attributes.size?.data?.id,
        size_name: qp.attributes.size?.data?.attributes?.name,
      })) || [];

    // Filtrar por color si se especificó
    if (colorName) {
      stock = stock.filter(
        (s) => s.color_name?.toLowerCase() === colorName.toLowerCase()
      );
    }

    // Filtrar por talla si se especificó
    if (sizeName) {
      stock = stock.filter((s) => s.size_name === sizeName);
    }

    return stock;
  },

  /**
   * Obtiene el precio actual del producto (considerando descuentos)
   */
  async getCurrentPrice(productId) {
    const product = await this.getProductById(productId);

    if (!product) return null;

    let price = parseFloat(product.price);

    if (product.discount && product.discount_type) {
      const now = new Date();

      // Verificar si el descuento está activo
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
   * Busca un color por nombre
   */
  async getColorByName(name) {
    const data = await graphqlClient.query(GET_COLOR_BY_NAME, { name });
    const color = data.colors?.data?.[0];
    if (!color) return null;
    return {
      id: color.id,
      name: color.attributes.name,
      class: color.attributes.class,
    };
  },

  /**
   * Busca una talla por nombre
   */
  async getSizeByName(name) {
    const data = await graphqlClient.query(GET_SIZE_BY_NAME, { name });
    const size = data.sizes?.data?.[0];
    if (!size) return null;
    return {
      id: size.id,
      name: size.attributes.name,
    };
  },
};
