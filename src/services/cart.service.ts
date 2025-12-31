import { graphqlClient } from "../graphql/client.js";
import {
  GET_CART_BY_USER,
  GET_CART_BY_ID,
  CREATE_CART,
  UPDATE_CART_PRICE,
  ADD_CART_ITEM,
  UPDATE_CART_ITEM,
  REMOVE_CART_ITEM,
} from "../graphql/queries/cart.js";
import { ProductService } from "./product.service.js";
import type { StockItem } from "../types/index.js";

// ============================================
// TYPES
// ============================================

export interface CartItem {
  id: string;
  quantity: number;
  product: {
    id: string;
    title: string;
    code: number;
    price: number;
    image_url?: string;
  } | null;
  color: { id: string; name: string } | null;
  size: { id: string; name: string } | null;
  subtotal: number;
}

export interface Cart {
  id: string;
  price: number;
  items: CartItem[];
  total_items: number;
}

// ============================================
// RESPONSE INTERFACES
// ============================================

interface CartItemData {
  id: string;
  attributes: {
    quantity: number;
    product?: {
      data: {
        id: string;
        attributes: {
          title: string;
          code: number;
          price: number;
          images?: {
            data: Array<{ id: string; attributes: { url: string } }>;
          };
        };
      } | null;
    };
    color?: {
      data: { id: string; attributes: { name: string } } | null;
    };
    size?: {
      data: { id: string; attributes: { name: string } } | null;
    };
  };
}

interface CartData {
  id: string;
  attributes: {
    price: number;
    details_orders?: {
      data: CartItemData[];
    };
  };
}

interface CartResponse {
  cart?: {
    data: CartData | null;
  };
}

interface CartsResponse {
  carts?: {
    data: CartData[];
  };
}

interface CreateCartResponse {
  createCart?: {
    data: {
      id: string;
      attributes: {
        price: number;
      };
    };
  };
}

interface CreateDetailsOrderResponse {
  createDetailsOrder?: {
    data: {
      id: string;
      attributes: {
        quantity: number;
      };
    };
  };
}

interface UpdateDetailsOrderResponse {
  updateDetailsOrder?: {
    data: {
      id: string;
      attributes: {
        quantity: number;
      };
    };
  };
}

interface DeleteDetailsOrderResponse {
  deleteDetailsOrder?: {
    data: {
      id: string;
    };
  };
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function extractCartData(cartData: CartData): Cart {
  const items: CartItem[] =
    cartData.attributes.details_orders?.data?.map((item) => {
      const product = item.attributes.product?.data;
      const productPrice = product?.attributes?.price || 0;

      return {
        id: item.id,
        quantity: item.attributes.quantity,
        product: product
          ? {
              id: product.id,
              title: product.attributes.title,
              code: product.attributes.code,
              price: productPrice,
              image_url: product.attributes.images?.data?.[0]?.attributes?.url,
            }
          : null,
        color: item.attributes.color?.data
          ? {
              id: item.attributes.color.data.id,
              name: item.attributes.color.data.attributes.name,
            }
          : null,
        size: item.attributes.size?.data
          ? {
              id: item.attributes.size.data.id,
              name: item.attributes.size.data.attributes.name,
            }
          : null,
        subtotal: item.attributes.quantity * productPrice,
      };
    }) || [];

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    id: cartData.id,
    price: cartData.attributes.price,
    items,
    total_items: totalItems,
  };
}

// ============================================
// CART SERVICE
// ============================================

export const CartService = {
  /**
   * Get cart by user ID
   */
  async getCartByUser(userId: string | number): Promise<Cart | null> {
    const data = await graphqlClient.query<CartsResponse>(GET_CART_BY_USER, {
      userId: userId.toString(),
    });

    const cartData = data.carts?.data?.[0];
    if (!cartData) return null;

    return extractCartData(cartData);
  },

  /**
   * Get cart by cart ID
   */
  async getCartById(cartId: string | number): Promise<Cart | null> {
    const data = await graphqlClient.query<CartResponse>(GET_CART_BY_ID, {
      id: cartId.toString(),
    });

    if (!data.cart?.data) return null;

    return extractCartData(data.cart.data);
  },

  /**
   * Create a new cart for a user
   */
  async createCart(userId?: string | number): Promise<{ id: string; price: number }> {
    const data = await graphqlClient.mutate<CreateCartResponse>(CREATE_CART, {
      price: 0,
      userId: userId?.toString() || null,
    });

    if (!data.createCart?.data?.id) {
      throw new Error("Failed to create cart");
    }

    return {
      id: data.createCart.data.id,
      price: 0,
    };
  },

  /**
   * Add item to cart
   */
  async addItem(
    cartId: string | number,
    productId: string | number,
    colorId: string | number,
    sizeId: string | number,
    quantity: number
  ): Promise<{ success: boolean; message: string; itemId?: string; newTotal?: number }> {
    // Verify stock availability
    const { stock } = await ProductService.getStock(productId);
    const stockItem = stock.find(
      (s: StockItem) =>
        s.color_id === colorId.toString() && s.size_id === sizeId.toString()
    );

    if (!stockItem) {
      return {
        success: false,
        message: "Product not available in this color/size combination",
      };
    }

    const totalStock = stockItem.quantity_showroom + stockItem.quantity_store_1;
    if (totalStock < quantity) {
      return {
        success: false,
        message: `Insufficient stock. Available: ${totalStock}`,
      };
    }

    // Add item to cart
    const data = await graphqlClient.mutate<CreateDetailsOrderResponse>(
      ADD_CART_ITEM,
      {
        cartId: cartId.toString(),
        productId: productId.toString(),
        colorId: colorId.toString(),
        sizeId: sizeId.toString(),
        quantity,
      }
    );

    if (!data.createDetailsOrder?.data?.id) {
      return {
        success: false,
        message: "Failed to add item to cart",
      };
    }

    // Update cart total
    const newTotal = await this.recalculateCartTotal(cartId);

    return {
      success: true,
      message: "Item added to cart",
      itemId: data.createDetailsOrder.data.id,
      newTotal,
    };
  },

  /**
   * Update item quantity in cart
   */
  async updateItemQuantity(
    itemId: string | number,
    quantity: number
  ): Promise<{ success: boolean; message: string }> {
    if (quantity <= 0) {
      return this.removeItem(itemId);
    }

    const data = await graphqlClient.mutate<UpdateDetailsOrderResponse>(
      UPDATE_CART_ITEM,
      {
        id: itemId.toString(),
        quantity,
      }
    );

    if (!data.updateDetailsOrder?.data?.id) {
      return {
        success: false,
        message: "Failed to update item quantity",
      };
    }

    return {
      success: true,
      message: "Item quantity updated",
    };
  },

  /**
   * Remove item from cart
   */
  async removeItem(
    itemId: string | number
  ): Promise<{ success: boolean; message: string }> {
    const data = await graphqlClient.mutate<DeleteDetailsOrderResponse>(
      REMOVE_CART_ITEM,
      {
        id: itemId.toString(),
      }
    );

    if (!data.deleteDetailsOrder?.data?.id) {
      return {
        success: false,
        message: "Failed to remove item from cart",
      };
    }

    return {
      success: true,
      message: "Item removed from cart",
    };
  },

  /**
   * Clear all items from cart
   */
  async clearCart(cartId: string | number): Promise<{ success: boolean; message: string }> {
    const cart = await this.getCartById(cartId);
    if (!cart) {
      return {
        success: false,
        message: "Cart not found",
      };
    }

    // Remove all items
    for (const item of cart.items) {
      await this.removeItem(item.id);
    }

    // Reset cart price
    await graphqlClient.mutate(UPDATE_CART_PRICE, {
      id: cartId.toString(),
      price: 0,
    });

    return {
      success: true,
      message: "Cart cleared",
    };
  },

  /**
   * Recalculate cart total
   */
  async recalculateCartTotal(cartId: string | number): Promise<number> {
    const cart = await this.getCartById(cartId);
    if (!cart) return 0;

    const total = cart.items.reduce((sum, item) => sum + item.subtotal, 0);

    await graphqlClient.mutate(UPDATE_CART_PRICE, {
      id: cartId.toString(),
      price: total,
    });

    return total;
  },
};
