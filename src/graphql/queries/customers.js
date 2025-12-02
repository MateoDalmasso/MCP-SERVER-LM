// ============================================
// FRAGMENTS
// ============================================

export const CUSTOMER_FRAGMENT = `
  fragment customerFragment on CustomerEntityResponseCollection {
    data {
      id
      attributes {
        name
        cuit
        business_name
        bill_type
        province
        location
        address
        transport
        phone
        email
        avatar
        condition
        where_to_pick_up
        value_to_declare
        price_to_declare
      }
    }
  }
`;

export const CUSTOMER_SINGLE_FRAGMENT = `
  fragment customerSingleFragment on CustomerEntityResponse {
    data {
      id
      attributes {
        name
        cuit
        business_name
        bill_type
        province
        location
        address
        transport
        phone
        email
        avatar
        condition
        where_to_pick_up
        value_to_declare
        price_to_declare
      }
    }
  }
`;

// ============================================
// QUERIES
// ============================================

/**
 * Buscar clientes por teléfono
 */
export const SEARCH_CUSTOMERS_BY_PHONE = `
  query SearchCustomersByPhone($phone: String!) {
    customers(
      filters: { phone: { contains: $phone } }
      pagination: { limit: 5 }
    ) {
      ...customerFragment
    }
  }
  ${CUSTOMER_FRAGMENT}
`;

/**
 * Buscar clientes por email
 */
export const SEARCH_CUSTOMERS_BY_EMAIL = `
  query SearchCustomersByEmail($email: String!) {
    customers(
      filters: { email: { containsi: $email } }
      pagination: { limit: 5 }
    ) {
      ...customerFragment
    }
  }
  ${CUSTOMER_FRAGMENT}
`;

/**
 * Buscar clientes por CUIT
 */
export const SEARCH_CUSTOMERS_BY_CUIT = `
  query SearchCustomersByCuit($cuit: Long!) {
    customers(
      filters: { cuit: { eq: $cuit } }
      pagination: { limit: 5 }
    ) {
      ...customerFragment
    }
  }
  ${CUSTOMER_FRAGMENT}
`;

/**
 * Buscar clientes con filtros múltiples
 */
export const SEARCH_CUSTOMERS = `
  query SearchCustomers($pattern: String!) {
    customers(
      filters: { search_input: { contains: $pattern } }
      pagination: { limit: 10 }
      sort: "name:ASC"
    ) {
      ...customerFragment
    }
  }
  ${CUSTOMER_FRAGMENT}
`;

/**
 * Obtener cliente por ID
 */
export const GET_CUSTOMER_BY_ID = `
  query GetCustomerById($id: ID!) {
    customer(id: $id) {
      ...customerSingleFragment
    }
  }
  ${CUSTOMER_SINGLE_FRAGMENT}
`;

// ============================================
// MUTATIONS
// ============================================

/**
 * Crear cliente
 */
export const CREATE_CUSTOMER = `
  mutation CreateCustomer(
    $name: String
    $businessName: String!
    $cuit: Long!
    $billType: ENUM_CUSTOMER_BILL_TYPE!
    $condition: ENUM_CUSTOMER_CONDITION
    $province: String!
    $location: String!
    $transport: String
    $address: String
    $phone: Long!
    $email: String!
    $avatar: Int
    $whereToPickUp: ENUM_CUSTOMER_WHERE_TO_PICK_UP
    $valueToDeclare: ENUM_CUSTOMER_VALUE_TO_DECLARE
    $priceToDeclare: Float
  ) {
    createCustomer(
      data: {
        name: $name
        business_name: $businessName
        cuit: $cuit
        bill_type: $billType
        condition: $condition
        province: $province
        location: $location
        transport: $transport
        address: $address
        phone: $phone
        email: $email
        avatar: $avatar
        where_to_pick_up: $whereToPickUp
        value_to_declare: $valueToDeclare
        price_to_declare: $priceToDeclare
      }
    ) {
      data {
        id
        attributes {
          name
          business_name
          cuit
          email
          phone
        }
      }
    }
  }
`;

/**
 * Actualizar cliente
 */
export const UPDATE_CUSTOMER = `
  mutation UpdateCustomer(
    $id: ID!
    $name: String
    $businessName: String
    $cuit: Long
    $billType: ENUM_CUSTOMER_BILL_TYPE
    $condition: ENUM_CUSTOMER_CONDITION
    $province: String
    $location: String
    $transport: String
    $address: String
    $phone: Long
    $email: String
  ) {
    updateCustomer(
      id: $id
      data: {
        name: $name
        business_name: $businessName
        cuit: $cuit
        bill_type: $billType
        condition: $condition
        province: $province
        location: $location
        transport: $transport
        address: $address
        phone: $phone
        email: $email
      }
    ) {
      data {
        id
      }
    }
  }
`;
