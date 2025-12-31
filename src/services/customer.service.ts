import { graphqlClient } from "../graphql/client.js";
import {
  CREATE_CUSTOMER,
  GET_CUSTOMER_BY_ID,
  SEARCH_CUSTOMERS,
  SEARCH_CUSTOMERS_BY_CUIT,
  SEARCH_CUSTOMERS_BY_EMAIL,
  SEARCH_CUSTOMERS_BY_PHONE,
  UPDATE_CUSTOMER,
} from "../graphql/queries/customers.js";
import type {
  Customer,
  CustomerBillType,
  CustomerCondition,
  CustomerCreateInput,
  CustomerSearchParams,
  CustomerValueToDeclare,
  CustomerWhereToPickUp,
  IdentifyCustomerResult,
  StrapiEntity,
} from "../types/index.js";

interface CustomerAttributes {
  name?: string;
  cuit: number;
  business_name: string;
  bill_type: CustomerBillType;
  province: string;
  location: string;
  address?: string;
  transport?: string;
  phone: number;
  email: string;
  avatar?: number;
  condition?: CustomerCondition;
  where_to_pick_up?: CustomerWhereToPickUp;
  value_to_declare?: CustomerValueToDeclare;
  price_to_declare?: number;
}

interface CustomersResponse {
  customers?: {
    data: Array<StrapiEntity<CustomerAttributes>>;
  };
}

interface CustomerResponse {
  customer?: {
    data: StrapiEntity<CustomerAttributes> | null;
  };
}

interface CreateCustomerResponse {
  createCustomer?: {
    data: StrapiEntity<CustomerAttributes>;
  };
}

/**
 * Extracts customer data from Strapi GraphQL response format
 */
function extractCustomerData(
  data: StrapiEntity<CustomerAttributes> | null
): Customer | null {
  if (!data) return null;
  return {
    id: data.id,
    ...data.attributes,
  };
}

export const CustomerService = {
  /**
   * Find a customer by phone, email or CUIT
   */
  async findCustomer({
    telefono,
    email,
    cuit,
  }: CustomerSearchParams): Promise<Customer | null> {
    let result: StrapiEntity<CustomerAttributes> | null = null;

    // Search by phone
    if (telefono) {
      const cleanPhone = telefono.replace(/\D/g, "");
      const data = await graphqlClient.query<CustomersResponse>(
        SEARCH_CUSTOMERS_BY_PHONE,
        { phone: cleanPhone }
      );
      if (data.customers?.data?.length) {
        result = data.customers.data[0];
      }
    }

    // Search by email
    if (!result && email) {
      const data = await graphqlClient.query<CustomersResponse>(
        SEARCH_CUSTOMERS_BY_EMAIL,
        { email: email.toLowerCase() }
      );
      if (data.customers?.data?.length) {
        result = data.customers.data[0];
      }
    }

    // Search by CUIT
    if (!result && cuit) {
      const cleanCuit = cuit.replace(/\D/g, "");
      const data = await graphqlClient.query<CustomersResponse>(
        SEARCH_CUSTOMERS_BY_CUIT,
        { cuit: parseInt(cleanCuit) }
      );
      if (data.customers?.data?.length) {
        result = data.customers.data[0];
      }
    }

    return extractCustomerData(result);
  },

  /**
   * Search customers by pattern
   */
  async searchCustomers(pattern: string): Promise<Customer[]> {
    const data = await graphqlClient.query<CustomersResponse>(
      SEARCH_CUSTOMERS,
      {
        pattern,
      }
    );
    return (
      (data.customers?.data
        ?.map(extractCustomerData)
        .filter(Boolean) as Customer[]) || []
    );
  },

  /**
   * Get a customer by ID
   */
  async getCustomerById(id: string): Promise<Customer | null> {
    const data = await graphqlClient.query<CustomerResponse>(
      GET_CUSTOMER_BY_ID,
      {
        id,
      }
    );
    return extractCustomerData(data.customer?.data ?? null);
  },

  /**
   * Create a new customer
   */
  async createCustomer(customerData: CustomerCreateInput): Promise<Customer> {
    // Check if already exists
    const existing = await this.findCustomer({
      email: customerData.email,
      cuit: customerData.cuit,
      telefono: customerData.phone,
    });

    if (existing) {
      throw new Error(
        `A customer with that email, CUIT or phone already exists. ID: ${existing.id}`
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

    const data = await graphqlClient.mutate<CreateCustomerResponse>(
      CREATE_CUSTOMER,
      variables
    );

    const created = data.createCustomer?.data;
    if (!created) {
      throw new Error("Failed to create customer");
    }

    return {
      id: created.id,
      ...created.attributes,
    };
  },

  /**
   * Identify a customer by phone or CUIT/DNI
   * Used for WhatsApp flow
   */
  async identifyCustomer({
    phone,
    document,
  }: {
    phone?: string;
    document?: string;
  }): Promise<IdentifyCustomerResult> {
    // First try by phone
    if (phone) {
      const customer = await this.findCustomer({ telefono: phone });
      if (customer) {
        return {
          found: true,
          method: "phone",
          customer,
        };
      }
    }

    // If not found by phone, try by document (CUIT/DNI)
    if (document) {
      const customer = await this.findCustomer({ cuit: document });
      if (customer) {
        return {
          found: true,
          method: "document",
          customer,
        };
      }
    }

    return {
      found: false,
      method: null,
      customer: null,
    };
  },

  /**
   * Update customer data
   */
  async updateCustomer(
    customerId: string | number,
    updates: {
      name?: string;
      business_name?: string;
      phone?: string;
      email?: string;
      province?: string;
      location?: string;
      address?: string;
      transport?: string;
      bill_type?: CustomerBillType;
      condition?: CustomerCondition;
    }
  ): Promise<{ success: boolean; message: string }> {
    // Verify customer exists
    const existing = await this.getCustomerById(customerId.toString());
    if (!existing) {
      return {
        success: false,
        message: "Customer not found",
      };
    }

    // Build variables for update
    const variables: Record<string, unknown> = {
      id: customerId.toString(),
    };

    if (updates.name !== undefined) variables.name = updates.name;
    if (updates.business_name !== undefined)
      variables.businessName = updates.business_name;
    if (updates.phone !== undefined)
      variables.phone = parseInt(updates.phone.replace(/\D/g, ""));
    if (updates.email !== undefined)
      variables.email = updates.email.toLowerCase();
    if (updates.province !== undefined) variables.province = updates.province;
    if (updates.location !== undefined) variables.location = updates.location;
    if (updates.address !== undefined) variables.address = updates.address;
    if (updates.transport !== undefined) variables.transport = updates.transport;
    if (updates.bill_type !== undefined) variables.billType = updates.bill_type;
    if (updates.condition !== undefined) variables.condition = updates.condition;

    interface UpdateCustomerResponse {
      updateCustomer?: {
        data: {
          id: string;
        };
      };
    }

    const data = await graphqlClient.mutate<UpdateCustomerResponse>(
      UPDATE_CUSTOMER,
      variables
    );

    if (!data.updateCustomer?.data) {
      return {
        success: false,
        message: "Failed to update customer",
      };
    }

    return {
      success: true,
      message: "Customer updated successfully",
    };
  },
};
