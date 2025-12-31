// ============================================
// CART QUERIES
// ============================================

export const GET_CART_BY_USER = `
  query GetCartByUser($userId: ID!) {
    carts(
      filters: { users_permissions_user: { id: { eq: $userId } } }
      pagination: { limit: 1 }
    ) {
      data {
        id
        attributes {
          price
          details_orders {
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
                      images {
                        data {
                          id
                          attributes {
                            url
                          }
                        }
                      }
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
  }
`;

export const GET_CART_BY_ID = `
  query GetCartById($id: ID!) {
    cart(id: $id) {
      data {
        id
        attributes {
          price
          details_orders {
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
  }
`;

// ============================================
// CART MUTATIONS
// ============================================

export const CREATE_CART = `
  mutation CreateCart($price: Float!, $userId: ID) {
    createCart(
      data: {
        price: $price
        users_permissions_user: $userId
      }
    ) {
      data {
        id
        attributes {
          price
        }
      }
    }
  }
`;

export const UPDATE_CART_PRICE = `
  mutation UpdateCartPrice($id: ID!, $price: Float!) {
    updateCart(
      id: $id
      data: {
        price: $price
      }
    ) {
      data {
        id
        attributes {
          price
        }
      }
    }
  }
`;

export const DELETE_CART = `
  mutation DeleteCart($id: ID!) {
    deleteCart(id: $id) {
      data {
        id
      }
    }
  }
`;

// ============================================
// CART ITEM (DETAILS ORDER) MUTATIONS
// ============================================

export const ADD_CART_ITEM = `
  mutation AddCartItem(
    $cartId: ID!
    $productId: ID!
    $colorId: ID!
    $sizeId: ID!
    $quantity: Int!
  ) {
    createDetailsOrder(
      data: {
        cart: $cartId
        product: $productId
        color: $colorId
        size: $sizeId
        quantity: $quantity
      }
    ) {
      data {
        id
        attributes {
          quantity
        }
      }
    }
  }
`;

export const UPDATE_CART_ITEM = `
  mutation UpdateCartItem($id: ID!, $quantity: Int!) {
    updateDetailsOrder(
      id: $id
      data: {
        quantity: $quantity
      }
    ) {
      data {
        id
        attributes {
          quantity
        }
      }
    }
  }
`;

export const REMOVE_CART_ITEM = `
  mutation RemoveCartItem($id: ID!) {
    deleteDetailsOrder(id: $id) {
      data {
        id
      }
    }
  }
`;
