// Customer types
export interface Customer {
  id: string;
  name?: string;
  cuit: number;
  business_name: string;
  bill_type: "A" | "B";
  province: string;
  location: string;
  address?: string;
  transport?: string;
  phone: number;
  email: string;
  avatar?: number;
  condition?: "Responsable inscripto" | "Monotributista" | "Consumidor final";
  where_to_pick_up?: string;
  value_to_declare?: string;
  price_to_declare?: number;
}

export interface CustomerCreateInput {
  name?: string;
  business_name: string;
  cuit: string;
  phone: string;
  email: string;
  province: string;
  location: string;
  address?: string;
  transport?: string;
  bill_type: "A" | "B";
  condition?: "Responsable inscripto" | "Monotributista" | "Consumidor final";
  where_to_pick_up?: string;
  value_to_declare?: string;
  price_to_declare?: number;
}

export interface CustomerSearchParams {
  telefono?: string;
  email?: string;
  cuit?: string;
}

export interface IdentifyCustomerResult {
  found: boolean;
  method: "phone" | "document" | null;
  customer: Customer | null;
}

// Product types
export interface Product {
  id: string;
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
  images?: Array<{ id: string; url: string }>;
  categories?: Array<{ id: string; name: string; slug: string }>;
  line?: { id: string; name: string; slug: string } | null;
  sizes?: Array<{ id: string; name: string }>;
  colors?: Array<{ id: string; name: string; class?: string }>;
}

export interface ProductSearchParams {
  search?: string;
  code?: string;
  category?: string;
  limit?: number;
}

export interface StockItem {
  id: string;
  quantity_showroom: number;
  quantity_store_1: number;
  color_id?: string;
  color_name?: string;
  size_id?: string;
  size_name?: string;
}

export interface Color {
  id: string;
  name: string;
  class?: string;
}

export interface Size {
  id: string;
  name: string;
}

// Order types
export interface OrderItem {
  product_id: number;
  color_id: number;
  size_id: number;
  quantity: number;
}

export interface OrderCreateInput {
  customerId?: number;
  userId?: number;
  items: OrderItem[];
  deliveryType: "Retiro" | "Envío";
  notes?: string;
  orderType?: string;
}

export interface OrderDetail {
  id: string;
  quantity: number;
  controlled?: boolean;
  product?: {
    id: string;
    title: string;
    code: number;
    price: number;
  };
  color?: string;
  size?: string;
}

export interface Order {
  id: string;
  uuid: string;
  type_order: string;
  price: number;
  amount_paid: number;
  discounts?: number;
  prepared: boolean;
  assembly: boolean;
  finalized: boolean;
  controlled: boolean;
  type_delivery: string;
  type_pay?: string;
  tracking_code?: string;
  tracking_link?: string;
  date_retire?: string;
  date_expiration?: string;
  notes_customer?: string;
  detail_sells?: string;
  createdAt: string;
  updatedAt?: string;
  deleted?: boolean;
  place?: { id: string; name: string };
  place_to_retire?: { id: string; name: string; address?: string };
  customer?: {
    user_id: string;
    name: string;
    lastname?: string;
    email: string;
    customer_data?: Partial<Customer> & { id: string };
  };
  details_orders: OrderDetail[];
}

export interface FormattedOrderStatus {
  id: string;
  uuid: string;
  status: string;
  date: string;
  total_price: number;
  paid: number;
  pending_balance: number;
  delivery_type: string;
  tracking?: string;
  tracking_link?: string;
  pickup_location?: string;
  pickup_address?: string;
  items: Array<{
    product?: string;
    code?: number;
    quantity: number;
    color?: string;
    size?: string;
  }>;
}

// FAQ types
export interface FAQ {
  title: string;
  content: string;
  score?: number;
}

// GraphQL response types
export interface GraphQLResponse<T> {
  data?: T;
  errors?: Array<{ message: string }>;
}

export interface StrapiEntity<T> {
  id: string;
  attributes: T;
}

export interface StrapiCollection<T> {
  data: Array<StrapiEntity<T>>;
}

export interface StrapiSingle<T> {
  data: StrapiEntity<T> | null;
}
