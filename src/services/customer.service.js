import { graphqlClient } from "../graphql/client.js";
import {
  CREATE_CUSTOMER,
  GET_CUSTOMER_BY_ID,
  SEARCH_CUSTOMERS,
  SEARCH_CUSTOMERS_BY_CUIT,
  SEARCH_CUSTOMERS_BY_EMAIL,
  SEARCH_CUSTOMERS_BY_PHONE,
} from "../graphql/queries/customers.js";

/**
 * Extrae los datos del cliente del formato de respuesta de Strapi GraphQL
 */
function extractCustomerData(data) {
  if (!data) return null;
  return {
    id: data.id,
    ...data.attributes,
  };
}

export const CustomerService = {
  /**
   * Busca un cliente por teléfono, email o CUIT
   */
  async findCustomer({ telefono, email, cuit }) {
    let result = null;

    // Buscar por teléfono
    if (telefono) {
      const cleanPhone = telefono.replace(/\D/g, "");
      const data = await graphqlClient.query(SEARCH_CUSTOMERS_BY_PHONE, {
        phone: cleanPhone,
      });
      if (data.customers?.data?.length > 0) {
        result = data.customers.data[0];
      }
    }

    // Buscar por email
    if (!result && email) {
      const data = await graphqlClient.query(SEARCH_CUSTOMERS_BY_EMAIL, {
        email: email.toLowerCase(),
      });
      if (data.customers?.data?.length > 0) {
        result = data.customers.data[0];
      }
    }

    // Buscar por CUIT
    if (!result && cuit) {
      const cleanCuit = cuit.replace(/\D/g, "");
      const data = await graphqlClient.query(SEARCH_CUSTOMERS_BY_CUIT, {
        cuit: parseInt(cleanCuit),
      });
      if (data.customers?.data?.length > 0) {
        result = data.customers.data[0];
      }
    }

    return extractCustomerData(result);
  },

  /**
   * Busca clientes por patrón de búsqueda
   */
  async searchCustomers(pattern) {
    const data = await graphqlClient.query(SEARCH_CUSTOMERS, { pattern });
    return data.customers?.data?.map(extractCustomerData) || [];
  },

  /**
   * Obtiene un cliente por ID
   */
  async getCustomerById(id) {
    const data = await graphqlClient.query(GET_CUSTOMER_BY_ID, { id });
    return extractCustomerData(data.customer?.data);
  },

  /**
   * Crea un nuevo cliente
   */
  async createCustomer(customerData) {
    // Verificar si ya existe
    const existing = await this.findCustomer({
      email: customerData.email,
      cuit: customerData.cuit,
      telefono: customerData.phone,
    });

    if (existing) {
      throw new Error(
        `Ya existe un cliente con ese email, CUIT o teléfono. ID: ${existing.id}`
      );
    }

    const variables = {
      name: customerData.name || "",
      businessName: customerData.business_name,
      cuit: parseInt(customerData.cuit.replace(/\D/g, "")),
      billType: customerData.bill_type,
      condition: customerData.condition || null,
      province: customerData.province,
      location: customerData.location,
      transport: customerData.transport || null,
      address: customerData.address || null,
      phone: parseInt(customerData.phone.replace(/\D/g, "")),
      email: customerData.email.toLowerCase(),
      avatar: Math.floor(Math.random() * 8) + 1,
      whereToPickUp: customerData.where_to_pick_up || null,
      valueToDeclare: customerData.value_to_declare || null,
      priceToDeclare: customerData.price_to_declare || null,
    };

    const data = await graphqlClient.mutate(CREATE_CUSTOMER, variables);

    const created = data.createCustomer?.data;
    return {
      id: created.id,
      ...created.attributes,
    };
  },

  /**
   * Identifica a un cliente por teléfono o CUIT/DNI
   * Usado para el flujo de WhatsApp
   */
  async identificarCliente({ telefono, documento }) {
    // Primero intentar por teléfono
    if (telefono) {
      const cliente = await this.findCustomer({ telefono });
      if (cliente) {
        return {
          encontrado: true,
          metodo: "telefono",
          cliente,
        };
      }
    }

    // Si no se encontró por teléfono, intentar por documento (CUIT/DNI)
    if (documento) {
      const cliente = await this.findCustomer({ cuit: documento });
      if (cliente) {
        return {
          encontrado: true,
          metodo: "documento",
          cliente,
        };
      }
    }

    return {
      encontrado: false,
      metodo: null,
      cliente: null,
    };
  },
};
