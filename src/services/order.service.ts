import { graphqlClient } from "../graphql/client.js";
import {
  CREATE_DETAIL_ORDER,
  CREATE_ORDER,
  GET_ORDER_BY_ID,
  GET_ORDER_BY_UUID,
  GET_ORDERS_BY_CUSTOMER_PHONE,
  GET_ORDERS_BY_USER_ID,
  UPDATE_QUANTITY_PRODUCT,
  CANCEL_ORDER,
  GET_CUSTOMER_ORDER_HISTORY,
} from "../graphql/queries/orders.js";
import type {
  DeliveryType,
  FormattedOrderStatus,
  Order,
  OrderCreateInput,
  OrderPayType,
  OrderType,
  StrapiEntity,
} from "../types/index.js";
import { ProductService } from "./product.service.js";

interface OrderAttributes {
  uuid: string;
  type_order: OrderType | string;
  price: number;
  amount_paid: number;
  discounts?: number;
  prepared: boolean;
  assembly: boolean;
  finalized: boolean;
  controlled: boolean;
  type_delivery: DeliveryType | string;
  type_pay?: OrderPayType;
  tracking_code?: string;
  tracking_link?: string;
  date_retire?: string;
  date_expiration?: string;
  notes_customer?: string;
  detail_sells?: string;
  createdAt: string;
  updatedAt?: string;
  deleted?: boolean;
  place?: { data: { id: string; attributes: { name: string } } | null };
  place_to_retire?: {
    data: { id: string; attributes: { name: string; address?: string } } | null;
  };
  users_permissions_user_customer?: {
    data: {
      id: string;
      attributes: {
        name: string;
        lastname?: string;
        email: string;
        customer?: {
          data: {
            id: string;
            attributes: {
              name?: string;
              business_name: string;
              phone: number;
              email: string;
            };
          } | null;
        };
      };
    } | null;
  };
  details_orders?: {
    data: Array<{
      id: string;
      attributes: {
        quantity: number;
        controlled?: boolean;
        product?: {
          data: {
            id: string;
            attributes: { title: string; code: number; price: number };
          } | null;
        };
        color?: { data: { attributes: { name: string } } | null };
        size?: { data: { attributes: { name: string } } | null };
      };
    }>;
  };
}

interface OrdersResponse {
  orders?: { data: Array<StrapiEntity<OrderAttributes>> };
}

interface OrderResponse {
  order?: { data: StrapiEntity<OrderAttributes> | null };
}

interface CreateOrderResponse {
  createOrder?: {
    data: {
      id: string;
      attributes: {
        uuid: string;
        price: number;
        type_order: string;
        type_delivery: string;
        createdAt: string;
      };
    };
  };
}

interface CreateDetailOrderResponse {
  createDetailsOrder?: { data: { id: string } };
}

interface UpdateQuantityProductResponse {
  updateQuantityProduct?: { data: { id: string } };
}

/**
 * Extract order data from Strapi GraphQL response format
 */
function extractOrderData(
  data: StrapiEntity<OrderAttributes> | null
): Order | null {
  if (!data) return null;

  const attrs = data.attributes;
  return {
    id: data.id,
    uuid: attrs.uuid,
    type_order: attrs.type_order,
    price: attrs.price,
    amount_paid: attrs.amount_paid,
    discounts: attrs.discounts,
    prepared: attrs.prepared,
    assembly: attrs.assembly,
    finalized: attrs.finalized,
    controlled: attrs.controlled,
    type_delivery: attrs.type_delivery,
    type_pay: attrs.type_pay,
    tracking_code: attrs.tracking_code,
    tracking_link: attrs.tracking_link,
    date_retire: attrs.date_retire,
    date_expiration: attrs.date_expiration,
    notes_customer: attrs.notes_customer,
    detail_sells: attrs.detail_sells,
    createdAt: attrs.createdAt,
    updatedAt: attrs.updatedAt,
    deleted: attrs.deleted,
    place: attrs.place?.data
      ? {
          id: attrs.place.data.id,
          name: attrs.place.data.attributes.name,
        }
      : undefined,
    place_to_retire: attrs.place_to_retire?.data
      ? {
          id: attrs.place_to_retire.data.id,
          name: attrs.place_to_retire.data.attributes.name,
          address: attrs.place_to_retire.data.attributes.address,
        }
      : undefined,
    customer: attrs.users_permissions_user_customer?.data
      ? {
          user_id: attrs.users_permissions_user_customer.data.id,
          name: attrs.users_permissions_user_customer.data.attributes.name,
          lastname:
            attrs.users_permissions_user_customer.data.attributes.lastname,
          email: attrs.users_permissions_user_customer.data.attributes.email,
          customer_data: attrs.users_permissions_user_customer.data.attributes
            .customer?.data
            ? {
                id: attrs.users_permissions_user_customer.data.attributes
                  .customer.data.id,
                ...attrs.users_permissions_user_customer.data.attributes
                  .customer.data.attributes,
              }
            : undefined,
        }
      : undefined,
    details_orders:
      attrs.details_orders?.data?.map((d) => ({
        id: d.id,
        quantity: d.attributes.quantity,
        controlled: d.attributes.controlled,
        product: d.attributes.product?.data
          ? {
              id: d.attributes.product.data.id,
              title: d.attributes.product.data.attributes.title,
              code: d.attributes.product.data.attributes.code,
              price: d.attributes.product.data.attributes.price,
            }
          : undefined,
        color: d.attributes.color?.data?.attributes?.name,
        size: d.attributes.size?.data?.attributes?.name,
      })) || [],
  };
}

interface ValidatedItem {
  product_id: number;
  color_id: number;
  size_id: number;
  quantity: number;
  product: Awaited<ReturnType<typeof ProductService.getProductById>>;
  price: number;
  subtotal: number;
  stockItem: {
    id: string;
    quantity_showroom: number;
    quantity_store_1: number;
  };
}

export const OrderService = {
  /**
   * Create a new order
   */
  async createOrder({
    customerId,
    userId,
    items,
    deliveryType,
    notes,
    orderType = "WhatsApp",
  }: OrderCreateInput): Promise<{
    id: string;
    uuid: string;
    price: number;
    type_delivery: string;
  }> {
    // Calculate total price and validate stock
    let totalPrice = 0;
    const validatedItems: ValidatedItem[] = [];

    for (const item of items) {
      const product = await ProductService.getProductById(item.product_id);
      if (!product) {
        throw new Error(`Product with ID ${item.product_id} not found`);
      }

      // Verify stock
      const { stock } = await ProductService.getStock(item.product_id);
      const stockItem = stock.find(
        (s) =>
          s.color_id === item.color_id.toString() &&
          s.size_id === item.size_id.toString()
      );

      if (!stockItem) {
        throw new Error(
          `No stock exists for product ${product.title} in that color/size`
        );
      }

      const availableStock =
        stockItem.quantity_showroom + stockItem.quantity_store_1;
      if (availableStock < item.quantity) {
        throw new Error(
          `Insufficient stock for ${product.title}. Available: ${availableStock}, Requested: ${item.quantity}`
        );
      }

      // Get current price
      const price = await ProductService.getCurrentPrice(item.product_id);
      if (price === null) {
        throw new Error(`Could not get price for product ${product.title}`);
      }

      validatedItems.push({
        ...item,
        product,
        price,
        subtotal: price * item.quantity,
        stockItem: {
          id: stockItem.id,
          quantity_showroom: stockItem.quantity_showroom,
          quantity_store_1: stockItem.quantity_store_1,
        },
      });

      totalPrice += price * item.quantity;
    }

    // Create expiration date (7 days from now)
    const dateExpiration = new Date();
    dateExpiration.setDate(dateExpiration.getDate() + 7);

    // Create the order
    const orderVariables = {
      price: totalPrice,
      typeOrder: orderType,
      prepared: true,
      detailSells: `Order created via ${orderType}`,
      typeDelivery: deliveryType,
      amountPaid: 0,
      place: "1", // Showroom by default
      placeToRetire: deliveryType === "Retiro" ? "2" : null,
      dateRetire: null,
      dateExpiration: dateExpiration.toISOString(),
      notesCustomer: notes || null,
      customer: userId || null,
    };

    const orderData = await graphqlClient.mutate<CreateOrderResponse>(
      CREATE_ORDER,
      orderVariables
    );
    const orderId = orderData.createOrder?.data?.id;
    const orderUuid = orderData.createOrder?.data?.attributes?.uuid;

    if (!orderId) {
      throw new Error("Error creating order");
    }

    // Create order details and update stock
    for (const item of validatedItems) {
      // Create detail
      await graphqlClient.mutate<CreateDetailOrderResponse>(
        CREATE_DETAIL_ORDER,
        {
          quantity: item.quantity,
          order: orderId,
          product: item.product_id,
          color: item.color_id,
          size: item.size_id,
        }
      );

      // Update stock
      let remainingQty = item.quantity;
      let newShowroom = item.stockItem.quantity_showroom;
      let newStore = item.stockItem.quantity_store_1;

      if (newShowroom >= remainingQty) {
        newShowroom -= remainingQty;
      } else {
        remainingQty -= newShowroom;
        newShowroom = 0;
        newStore = Math.max(0, newStore - remainingQty);
      }

      await graphqlClient.mutate<UpdateQuantityProductResponse>(
        UPDATE_QUANTITY_PRODUCT,
        {
          id: item.stockItem.id,
          quantityShowroom: newShowroom,
          quantityStore1: newStore,
        }
      );
    }

    return {
      id: orderId,
      uuid: orderUuid || "",
      price: totalPrice,
      type_delivery: deliveryType,
    };
  },

  /**
   * Get order status
   */
  async getOrderStatus(
    orderId?: number | string,
    orderUuid?: string
  ): Promise<Order | null> {
    if (orderId) {
      const data = await graphqlClient.query<OrderResponse>(GET_ORDER_BY_ID, {
        id: orderId.toString(),
      });
      return extractOrderData(data.order?.data ?? null);
    } else if (orderUuid) {
      const data = await graphqlClient.query<OrdersResponse>(
        GET_ORDER_BY_UUID,
        {
          uuid: orderUuid,
        }
      );
      const orders = data.orders?.data || [];
      if (orders.length === 0) {
        throw new Error("Order not found");
      }
      return extractOrderData(orders[0]);
    }

    throw new Error("Must provide orderId or orderUuid");
  },

  /**
   * Get customer orders by phone
   */
  async getOrdersByPhone(phone: string): Promise<Order[]> {
    const cleanPhone = phone.replace(/\D/g, "");
    const data = await graphqlClient.query<OrdersResponse>(
      GET_ORDERS_BY_CUSTOMER_PHONE,
      {
        phone: cleanPhone,
      }
    );

    return (
      (data.orders?.data?.map(extractOrderData).filter(Boolean) as Order[]) ||
      []
    );
  },

  /**
   * Get customer orders by user ID
   */
  async getOrdersByUserId(
    userId: string | number,
    page = 1,
    pageSize = 10
  ): Promise<Order[]> {
    const data = await graphqlClient.query<OrdersResponse>(
      GET_ORDERS_BY_USER_ID,
      {
        userId: userId.toString(),
        page,
        pageSize,
      }
    );

    return (
      (data.orders?.data?.map(extractOrderData).filter(Boolean) as Order[]) ||
      []
    );
  },

  /**
   * Format order status for customer display
   */
  formatOrderStatus(order: Order): FormattedOrderStatus {
    let status = "Pending";

    if (order.deleted) {
      status = "Cancelled";
    } else if (order.finalized) {
      status = "Delivered";
    } else if (order.assembly) {
      status =
        order.type_delivery === "Envío" ? "Ready to ship" : "Ready for pickup";
    } else if (order.prepared) {
      status = "In preparation";
    }

    return {
      id: order.id,
      uuid: order.uuid,
      status,
      date: order.createdAt,
      total_price: order.price,
      paid: order.amount_paid,
      pending_balance: order.price - order.amount_paid,
      delivery_type: order.type_delivery,
      tracking: order.tracking_code,
      tracking_link: order.tracking_link,
      pickup_location: order.place_to_retire?.name,
      pickup_address: order.place_to_retire?.address,
      items: order.details_orders.map((d) => ({
        product: d.product?.title,
        code: d.product?.code,
        quantity: d.quantity,
        color: d.color,
        size: d.size,
      })),
    };
  },

  /**
   * Cancel an order
   */
  async cancelOrder(
    orderId: string | number,
    reason?: string
  ): Promise<{ success: boolean; message: string }> {
    // First check if order exists and can be cancelled
    const order = await this.getOrderStatus(
      typeof orderId === "number" ? orderId : parseInt(orderId)
    );

    if (!order) {
      return {
        success: false,
        message: "Order not found",
      };
    }

    if (order.deleted) {
      return {
        success: false,
        message: "Order is already cancelled",
      };
    }

    if (order.finalized) {
      return {
        success: false,
        message: "Cannot cancel a finalized/delivered order",
      };
    }

    // Cancel the order
    interface CancelOrderResponse {
      updateOrder?: {
        data: {
          id: string;
          attributes: {
            uuid: string;
            deleted: boolean;
            note_cancelled?: string;
          };
        };
      };
    }

    const data = await graphqlClient.mutate<CancelOrderResponse>(CANCEL_ORDER, {
      id: orderId.toString(),
      noteCancelled: reason || "Cancelled via WhatsApp",
    });

    if (!data.updateOrder?.data) {
      return {
        success: false,
        message: "Failed to cancel order",
      };
    }

    return {
      success: true,
      message: `Order #${orderId} has been cancelled`,
    };
  },

  /**
   * Get order history for a customer
   */
  async getCustomerOrderHistory(
    customerId: string | number,
    page: number = 1,
    pageSize: number = 10
  ): Promise<Order[]> {
    const data = await graphqlClient.query<OrdersResponse>(
      GET_CUSTOMER_ORDER_HISTORY,
      {
        customerId: customerId.toString(),
        page,
        pageSize,
      }
    );

    return (
      (data.orders?.data?.map(extractOrderData).filter(Boolean) as Order[]) ||
      []
    );
  },
};
