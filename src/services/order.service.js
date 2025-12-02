import { graphqlClient } from "../graphql/client.js";
import {
  CREATE_DETAIL_ORDER,
  CREATE_ORDER,
  GET_ORDER_BY_ID,
  GET_ORDER_BY_UUID,
  GET_ORDERS_BY_CUSTOMER_PHONE,
  GET_ORDERS_BY_USER_ID,
  UPDATE_QUANTITY_PRODUCT,
} from "../graphql/queries/orders.js";
import { ProductService } from "./product.service.js";

/**
 * Extrae los datos del pedido del formato de respuesta de Strapi GraphQL
 */
function extractOrderData(data) {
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
      : null,
    place_to_retire: attrs.place_to_retire?.data
      ? {
          id: attrs.place_to_retire.data.id,
          name: attrs.place_to_retire.data.attributes.name,
          address: attrs.place_to_retire.data.attributes.address,
        }
      : null,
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
            : null,
        }
      : null,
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
          : null,
        color: d.attributes.color?.data?.attributes?.name || null,
        size: d.attributes.size?.data?.attributes?.name || null,
      })) || [],
  };
}

export const OrderService = {
  /**
   * Crea un nuevo pedido
   */
  async createOrder({
    customerId,
    userId,
    items,
    deliveryType,
    notes,
    orderType = "WhatsApp",
  }) {
    // Calcular precio total y validar stock
    let totalPrice = 0;
    const validatedItems = [];

    for (const item of items) {
      const product = await ProductService.getProductById(item.producto_id);
      if (!product) {
        throw new Error(`Producto con ID ${item.producto_id} no encontrado`);
      }

      // Verificar stock
      const stock = await ProductService.getStock(item.producto_id);
      const stockItem = stock.find(
        (s) =>
          s.color_id === item.color_id.toString() &&
          s.size_id === item.talle_id.toString()
      );

      if (!stockItem) {
        throw new Error(
          `No existe stock para el producto ${product.title} en ese color/talle`
        );
      }

      const availableStock =
        stockItem.quantity_showroom + stockItem.quantity_store_1;
      if (availableStock < item.cantidad) {
        throw new Error(
          `Stock insuficiente para ${product.title}. Disponible: ${availableStock}, Solicitado: ${item.cantidad}`
        );
      }

      // Obtener precio actual
      const price = await ProductService.getCurrentPrice(item.producto_id);

      validatedItems.push({
        ...item,
        product,
        price,
        subtotal: price * item.cantidad,
        stockItem,
      });

      totalPrice += price * item.cantidad;
    }

    // Crear fecha de expiración (7 días desde ahora)
    const dateExpiration = new Date();
    dateExpiration.setDate(dateExpiration.getDate() + 7);

    // Crear el pedido
    const orderVariables = {
      price: totalPrice,
      typeOrder: orderType,
      prepared: true,
      detailSells: `Pedido creado via ${orderType}`,
      typeDelivery: deliveryType,
      amountPaid: 0,
      place: "1", // Showroom por defecto
      placeToRetire: deliveryType === "Retiro" ? "2" : null,
      dateRetire: null,
      dateExpiration: dateExpiration.toISOString(),
      notesCustomer: notes || null,
      customer: userId || null,
    };

    const orderData = await graphqlClient.mutate(CREATE_ORDER, orderVariables);
    const orderId = orderData.createOrder?.data?.id;
    const orderUuid = orderData.createOrder?.data?.attributes?.uuid;

    if (!orderId) {
      throw new Error("Error al crear el pedido");
    }

    // Crear los detalles del pedido y actualizar stock
    for (const item of validatedItems) {
      // Crear detalle
      await graphqlClient.mutate(CREATE_DETAIL_ORDER, {
        quantity: item.cantidad,
        order: orderId,
        product: item.producto_id,
        color: item.color_id,
        size: item.talle_id,
      });

      // Actualizar stock
      let remainingQty = item.cantidad;
      let newShowroom = item.stockItem.quantity_showroom;
      let newStore = item.stockItem.quantity_store_1;

      if (newShowroom >= remainingQty) {
        newShowroom -= remainingQty;
      } else {
        remainingQty -= newShowroom;
        newShowroom = 0;
        newStore = Math.max(0, newStore - remainingQty);
      }

      await graphqlClient.mutate(UPDATE_QUANTITY_PRODUCT, {
        id: item.stockItem.id,
        quantityShowroom: newShowroom,
        quantityStore1: newStore,
      });
    }

    return {
      id: orderId,
      uuid: orderUuid,
      price: totalPrice,
      type_delivery: deliveryType,
    };
  },

  /**
   * Obtiene el estado de un pedido
   */
  async getOrderStatus(orderId, orderUuid) {
    let data;

    if (orderId) {
      data = await graphqlClient.query(GET_ORDER_BY_ID, { id: orderId });
      return extractOrderData(data.order?.data);
    } else if (orderUuid) {
      data = await graphqlClient.query(GET_ORDER_BY_UUID, { uuid: orderUuid });
      const orders = data.orders?.data || [];
      if (orders.length === 0) {
        throw new Error("Pedido no encontrado");
      }
      return extractOrderData(orders[0]);
    }

    throw new Error("Debe proporcionar orderId o orderUuid");
  },

  /**
   * Obtiene los pedidos de un cliente por teléfono
   */
  async getOrdersByPhone(telefono) {
    const cleanPhone = telefono.replace(/\D/g, "");
    const data = await graphqlClient.query(GET_ORDERS_BY_CUSTOMER_PHONE, {
      phone: cleanPhone,
    });

    return data.orders?.data?.map(extractOrderData) || [];
  },

  /**
   * Obtiene los pedidos de un cliente por ID de usuario
   */
  async getOrdersByUserId(userId, page = 1, pageSize = 10) {
    const data = await graphqlClient.query(GET_ORDERS_BY_USER_ID, {
      userId,
      page,
      pageSize,
    });

    return data.orders?.data?.map(extractOrderData) || [];
  },

  /**
   * Formatea el estado del pedido para mostrarlo al cliente
   */
  formatOrderStatus(order) {
    let estado = "Pendiente";

    if (order.finalized) {
      estado = "Entregado";
    } else if (order.assembly) {
      estado =
        order.type_delivery === "Envío"
          ? "Listo para enviar"
          : "Listo para retirar";
    } else if (order.prepared) {
      estado = "En preparación";
    }

    return {
      id: order.id,
      uuid: order.uuid,
      estado,
      fecha: order.createdAt,
      precio_total: order.price,
      pagado: order.amount_paid,
      saldo_pendiente: order.price - order.amount_paid,
      tipo_entrega: order.type_delivery,
      tracking: order.tracking_code,
      link_tracking: order.tracking_link,
      lugar_retiro: order.place_to_retire?.name,
      direccion_retiro: order.place_to_retire?.address,
      items: order.details_orders.map((d) => ({
        producto: d.product?.title,
        codigo: d.product?.code,
        cantidad: d.quantity,
        color: d.color,
        talle: d.size,
      })),
    };
  },
};
