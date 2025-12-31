// ============================================
// FRAGMENTS
// ============================================

export const ORDER_FRAGMENT = `
  fragment orderFragment on OrderEntityResponseCollection {
    data {
      id
      attributes {
        uuid
        detail_sells
        detail_assembly
        detail_deliver
        type_order
        replacement_cost
        transfer_cost
        price
        amount_paid
        discounts
        validation_of_discounts
        prepared
        assembly
        finalized
        priority
        viewed
        controlled
        type_delivery
        type_pay
        tracking_code
        tracking_link
        date_retire
        date_expiration
        notes_customer
        date_last_save
        deleted
        createdAt
        updatedAt
        place_to_retire {
          data {
            id
            attributes {
              name
              address
            }
          }
        }
        place {
          data {
            id
            attributes {
              name
            }
          }
        }
        users_permissions_user_customer {
          data {
            id
            attributes {
              name
              lastname
              email
              customer {
                data {
                  id
                  attributes {
                    name
                    business_name
                    phone
                    email
                  }
                }
              }
            }
          }
        }
        details_orders(pagination: { limit: 1000 }) {
          data {
            id
            attributes {
              quantity
              controlled
              product {
                data {
                  id
                  attributes {
                    title
                    code
                    price
                  }
                }
              }
              color {
                data {
                  id
                  attributes {
                    name
                  }
                }
              }
              size {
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
    }
  }
`;

export const ORDER_SINGLE_FRAGMENT = `
  fragment orderSingleFragment on OrderEntityResponse {
    data {
      id
      attributes {
        uuid
        type_order
        price
        amount_paid
        discounts
        prepared
        assembly
        finalized
        controlled
        type_delivery
        tracking_code
        tracking_link
        date_retire
        notes_customer
        createdAt
        updatedAt
        place_to_retire {
          data {
            id
            attributes {
              name
              address
            }
          }
        }
        details_orders(pagination: { limit: 1000 }) {
          data {
            id
            attributes {
              quantity
              product {
                data {
                  id
                  attributes {
                    title
                    code
                    price
                  }
                }
              }
              color {
                data {
                  attributes {
                    name
                  }
                }
              }
              size {
                data {
                  attributes {
                    name
                  }
                }
              }
            }
          }
        }
      }
    }
  }
`;

// ============================================
// QUERIES
// ============================================

export const GET_ORDER_BY_UUID = `
  query GetOrderByUuid($uuid: String!) {
    orders(filters: { uuid: { eq: $uuid } }) {
      ...orderFragment
    }
  }
  ${ORDER_FRAGMENT}
`;

export const GET_ORDER_BY_ID = `
  query GetOrderById($id: ID!) {
    order(id: $id) {
      ...orderSingleFragment
    }
  }
  ${ORDER_SINGLE_FRAGMENT}
`;

export const GET_ORDERS_BY_USER_ID = `
  query GetOrdersByUserId($userId: ID!, $pageSize: Int!, $page: Int!) {
    orders(
      filters: {
        users_permissions_user_customer: { id: { eq: $userId } }
        price: { gt: 0 }
        deleted: { eq: false }
      }
      pagination: { pageSize: $pageSize, page: $page }
      sort: "createdAt:desc"
    ) {
      ...orderFragment
    }
  }
  ${ORDER_FRAGMENT}
`;

export const GET_ORDERS_BY_CUSTOMER_PHONE = `
  query GetOrdersByCustomerPhone($phone: String!) {
    orders(
      filters: {
        users_permissions_user_customer: { 
          customer: { phone: { contains: $phone } }
        }
        price: { gt: 0 }
        deleted: { eq: false }
      }
      pagination: { limit: 10 }
      sort: "createdAt:desc"
    ) {
      ...orderFragment
    }
  }
  ${ORDER_FRAGMENT}
`;

// ============================================
// MUTATIONS
// ============================================

export const CREATE_ORDER = `
  mutation CreateOrder(
    $price: Float!
    $typeOrder: ENUM_ORDER_TYPE_ORDER!
    $prepared: Boolean
    $detailSells: String
    $typeDelivery: ENUM_ORDER_TYPE_DELIVERY!
    $amountPaid: Float!
    $place: ID!
    $placeToRetire: ID
    $dateRetire: DateTime
    $dateExpiration: DateTime
    $notesCustomer: String
    $customer: ID
  ) {
    createOrder(
      data: {
        price: $price
        type_order: $typeOrder
        prepared: $prepared
        detail_sells: $detailSells
        type_delivery: $typeDelivery
        amount_paid: $amountPaid
        place: $place
        place_to_retire: $placeToRetire
        date_retire: $dateRetire
        date_expiration: $dateExpiration
        notes_customer: $notesCustomer
        users_permissions_user_customer: $customer
      }
    ) {
      data {
        id
        attributes {
          uuid
          price
          type_order
          type_delivery
          createdAt
        }
      }
    }
  }
`;

export const CREATE_DETAIL_ORDER = `
  mutation CreateDetailOrder(
    $quantity: Int!
    $order: ID!
    $product: ID!
    $color: ID!
    $size: ID!
  ) {
    createDetailsOrder(
      data: {
        quantity: $quantity
        order: $order
        product: $product
        color: $color
        size: $size
      }
    ) {
      data {
        id
      }
    }
  }
`;

export const UPDATE_QUANTITY_PRODUCT = `
  mutation UpdateQuantityProduct(
    $id: ID!
    $quantityShowroom: Int
    $quantityStore1: Int
  ) {
    updateQuantityProduct(
      id: $id
      data: {
        quantity_showroom: $quantityShowroom
        quantity_store_1: $quantityStore1
      }
    ) {
      data {
        id
      }
    }
  }
`;

export const CANCEL_ORDER = `
  mutation CancelOrder($id: ID!, $noteCancelled: String) {
    updateOrder(
      id: $id
      data: {
        deleted: true
        note_cancelled: $noteCancelled
      }
    ) {
      data {
        id
        attributes {
          uuid
          deleted
          note_cancelled
        }
      }
    }
  }
`;

export const GET_CUSTOMER_ORDER_HISTORY = `
  query GetCustomerOrderHistory($customerId: ID!, $pageSize: Int!, $page: Int!) {
    orders(
      filters: {
        users_permissions_user_customer: { customer: { id: { eq: $customerId } } }
        price: { gt: 0 }
      }
      pagination: { pageSize: $pageSize, page: $page }
      sort: "createdAt:desc"
    ) {
      ...orderFragment
    }
  }
  ${ORDER_FRAGMENT}
`;
