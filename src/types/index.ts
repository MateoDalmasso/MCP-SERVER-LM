// ==============================================
// Customer Types (aligned with frontend types)
// ==============================================

/** Customer invoice types */
export type CustomerBillType = "A" | "B";

/** Customer tax conditions */
export type CustomerCondition =
  | "Responsable inscripto"
  | "Monotributista"
  | "Consumidor final";

/** Where customer picks up orders */
export type CustomerWhereToPickUp = "Sucursal" | "Domicilio";

/** Value to declare for shipping */
export type CustomerValueToDeclare = "Minimo" | "Mitad" | "Total" | "Otro";

export interface Customer {
  id: string;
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
  bill_type: CustomerBillType;
  condition?: CustomerCondition;
  where_to_pick_up?: CustomerWhereToPickUp;
  value_to_declare?: CustomerValueToDeclare;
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

// ==============================================
// Product Types (aligned with frontend types)
// ==============================================

/** Product discount type */
export type ProductDiscountType = "porcentaje" | "precio";

/** Product line for size charts */
export type ProductLine =
  | "Linea New Born"
  | "Linea Babies"
  | "Linea Kids"
  | "Linea Teens";

export interface ProductColor {
  id: string;
  name: string;
  class?: string;
  border?: string;
}

export interface ProductSize {
  id: string;
  name: string;
}

export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
}

export interface ProductImage {
  id: string;
  url: string;
}

export interface Product {
  id: string;
  title: string;
  slug?: string;
  code: number;
  price: number;
  details?: string;
  discount?: number;
  discount_type?: ProductDiscountType;
  start_discount?: string;
  end_discount?: string;
  active: boolean;
  visible: boolean;
  sold_out: boolean;
  discontinuous?: boolean;
  deleted?: boolean;
  updatedAt?: string;
  images?: ProductImage[];
  categories?: ProductCategory[];
  line?: { id: string; name: string; slug: string } | null;
  cloth?: { id: string; name: string; slug: string } | null;
  sizes?: ProductSize[];
  colors?: ProductColor[];
}

export interface ProductSearchParams {
  search?: string;
  code?: string;
  category?: string;
  line?: string;
  cloth?: string;
  limit?: number;
}

/** Product line (age range) */
export interface ProductLineEntity {
  id: string;
  name: string;
  slug: string;
  active: boolean;
}

/** Product cloth/fabric type */
export interface ProductClothEntity {
  id: string;
  name: string;
  slug: string;
  active: boolean;
}

/** Stock quantity per location */
export type StockPlace = "quantity_showroom" | "quantity_store_1";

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

// ==============================================
// Order Types (aligned with frontend types)
// ==============================================

/** Order origin/channel */
export type OrderType =
  | "Showroom"
  | "WhatsApp"
  | "Instagram"
  | "TikTok"
  | "MercadoLibre"
  | "Tienda";

/** Delivery type */
export type DeliveryType = "Retiro" | "Envío";

/** Payment type */
export type OrderPayType =
  | "Efectivo"
  | "Transferencia"
  | "Cheque"
  | "MercadoPago"
  | "Otro";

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
  deliveryType: DeliveryType;
  notes?: string;
  orderType?: OrderType | string;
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

export interface OrderPlace {
  id: string;
  name: string;
  key?: string;
  address?: string;
}

export interface Order {
  id: string;
  uuid: string;
  type_order: OrderType | string;
  price: number;
  amount_paid: number;
  discounts?: number;
  replacement_cost?: number;
  transfer_cost?: number;
  validation_of_discounts?: boolean;
  priority?: boolean;
  viewed?: boolean;
  prepared: boolean;
  assembly: boolean;
  finalized: boolean;
  controlled: boolean;
  signed?: boolean;
  type_delivery: DeliveryType | string;
  type_pay?: OrderPayType;
  tracking_code?: string;
  tracking_link?: string;
  date_retire?: string;
  date_expiration?: string;
  date_last_save?: string;
  notes_customer?: string;
  detail_sells?: string;
  detail_assembly?: string;
  detail_deliver?: string;
  createdAt: string;
  updatedAt?: string;
  deleted?: boolean;
  place?: OrderPlace;
  place_to_retire?: OrderPlace;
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

// ==============================================
// FAQ Types
// ==============================================

export interface FAQ {
  title: string;
  content: string;
  score?: number;
}

// ==============================================
// GraphQL/Strapi Response Types
// ==============================================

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
