#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { CustomerService } from "./services/customer.service.js";
import { FaqService } from "./services/faq.service.js";
import { OrderService } from "./services/order.service.js";
import { ProductService } from "./services/product.service.js";
import { CatalogService } from "./services/catalog.service.js";
import { BusinessService } from "./services/business.service.js";
import { WhatsAppService } from "./services/whatsapp.service.js";
import { CartService, CartItem } from "./services/cart.service.js";

// Create MCP server
const server = new McpServer({
  name: "littlemanny-whatsapp",
  version: "1.0.0",
});

// ============================================
// MAIN TOOL: CUSTOMER IDENTIFICATION
// ============================================

server.tool(
  "identify_whatsapp_customer",
  `Identifies a customer who writes via WhatsApp. 
  FLOW:
  1. First searches by WhatsApp phone number
  2. If not found, asks customer for their DNI or CUIT to search
  3. If doesn't exist, returns that they're not registered to proceed with creation
  
  Use this tool at the start of each conversation to know who you're talking to.`,
  {
    phone: z
      .string()
      .describe("Customer's WhatsApp phone number (without +549)"),
    document: z
      .string()
      .optional()
      .describe("Customer's DNI or CUIT (only if phone didn't identify them)"),
  },
  async ({ phone, document }) => {
    try {
      const result = await CustomerService.identifyCustomer({
        phone,
        document,
      });

      if (result.found && result.customer) {
        const c = result.customer;
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  identified: true,
                  identification_method: result.method,
                  customer: {
                    id: c.id,
                    name: c.name || c.business_name,
                    business_name: c.business_name,
                    cuit: c.cuit,
                    phone: c.phone,
                    email: c.email,
                    province: c.province,
                    location: c.location,
                    address: c.address,
                    transport: c.transport,
                    bill_type: c.bill_type,
                    tax_condition: c.condition,
                  },
                  suggested_message: `Hi ${
                    c.name || c.business_name
                  }! How can I help you today?`,
                },
                null,
                2
              ),
            },
          ],
        };
      } else {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  identified: false,
                  searched_phone: phone,
                  searched_document: document || null,
                  suggested_message: document
                    ? "I couldn't find your registration. To assist you, I need you to register as a customer. Would you like me to help you with registration?"
                    : "I couldn't find your registered number. Could you provide your DNI or CUIT so I can look you up?",
                  next_action: document
                    ? "create_customer"
                    : "request_document",
                },
                null,
                2
              ),
            },
          ],
        };
      }
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

// ============================================
// CUSTOMER MANAGEMENT TOOLS
// ============================================

server.tool(
  "find_customer",
  "Finds a customer by phone number, email or CUIT.",
  {
    phone: z.string().optional().describe("Customer's phone number"),
    email: z.string().optional().describe("Customer's email"),
    cuit: z.string().optional().describe("Customer's CUIT"),
  },
  async ({ phone, email, cuit }) => {
    try {
      const customer = await CustomerService.findCustomer({
        telefono: phone,
        email,
        cuit,
      });

      if (customer) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  found: true,
                  customer: {
                    id: customer.id,
                    name: customer.name,
                    business_name: customer.business_name,
                    cuit: customer.cuit,
                    phone: customer.phone,
                    email: customer.email,
                    province: customer.province,
                    location: customer.location,
                    address: customer.address,
                    transport: customer.transport,
                    bill_type: customer.bill_type,
                    tax_condition: customer.condition,
                  },
                },
                null,
                2
              ),
            },
          ],
        };
      } else {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                found: false,
                message: "No customer found with the provided data",
              }),
            },
          ],
        };
      }
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

server.tool(
  "create_customer",
  `Creates a new wholesale customer in the system. 
  Use when the customer is not registered and wants to place an order.
  Required fields: business_name, cuit, phone, email, province, location, bill_type, tax_condition`,
  {
    name: z.string().optional().describe("Contact name"),
    business_name: z.string().describe("Business name (required)"),
    cuit: z.string().describe("Customer's CUIT (required)"),
    phone: z.string().describe("Phone number (required)"),
    email: z.string().describe("Customer's email (required)"),
    province: z.string().describe("Province (required)"),
    location: z.string().describe("City/Location (required)"),
    address: z.string().optional().describe("Full address"),
    transport: z.string().optional().describe("Preferred shipping transport"),
    bill_type: z.enum(["A", "B"]).describe("Invoice type: A or B (required)"),
    tax_condition: z
      .enum(["Responsable inscripto", "Monotributista", "Consumidor final"])
      .describe("Tax condition (required)"),
  },
  async (params) => {
    try {
      const customer = await CustomerService.createCustomer({
        name: params.name || "",
        business_name: params.business_name,
        cuit: params.cuit,
        phone: params.phone,
        email: params.email,
        province: params.province,
        location: params.location,
        address: params.address || "",
        transport: params.transport || "",
        bill_type: params.bill_type,
        condition: params.tax_condition,
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                success: true,
                message:
                  "Customer created successfully! You can now place orders.",
                customer: {
                  id: customer.id,
                  business_name: customer.business_name,
                  cuit: customer.cuit,
                  email: customer.email,
                },
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

// ============================================
// PRODUCT AND ORDER TOOLS
// ============================================

server.tool(
  "search_products",
  `Searches for available products. Returns maximum 10 products.
  The customer can filter by:
  - Product line (age range): "Linea New Born", "Linea Babies", "Linea Kids", "Linea Teens"
  - Fabric type (tela): e.g., "Jersey", "Frisa", "Interlock", etc.
  - Name or keyword
  - Exact product code
  
  Always ask the customer for at least one filter (line or fabric) to narrow down results.`,
  {
    search: z
      .string()
      .optional()
      .describe("Search term (name or part of name)"),
    code: z.string().optional().describe("Exact product code"),
    category: z.string().optional().describe("Category name"),
    line: z
      .string()
      .optional()
      .describe(
        "Product line/age range: 'Linea New Born', 'Linea Babies', 'Linea Kids', 'Linea Teens', 'New Born', 'Babies', 'Kids', 'Teens'"
      ),
    cloth: z
      .string()
      .optional()
      .describe("Fabric type (tela): e.g., 'Jersey', 'Frisa', 'Interlock'"),
  },
  async ({ search, code, category, line, cloth }) => {
    try {
      const products = await ProductService.searchProducts({
        search,
        code,
        category,
        line,
        cloth,
        limit: 10,
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                count: products.length,
                max_results: 10,
                filters_applied: {
                  search: search || null,
                  code: code || null,
                  line: line || null,
                  cloth: cloth || null,
                },
                products: products.map((p) => ({
                  id: p.id,
                  code: p.code,
                  name: p.title,
                  price: p.price,
                  discount: p.discount,
                  discount_type: p.discount_type,
                  available: !p.sold_out,
                  line: p.line?.name || null,
                  cloth: p.cloth?.name || null,
                  images: p.images || [],
                  sizes:
                    p.sizes?.map((s) => ({
                      id: s.id,
                      name: s.name,
                    })) || [],
                  colors:
                    p.colors?.map((c) => ({
                      id: c.id,
                      name: c.name,
                      class: c.class,
                    })) || [],
                })),
                suggestion:
                  products.length === 10
                    ? "Showing max 10 products. Ask the customer to refine their search with more filters."
                    : null,
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

server.tool(
  "check_stock",
  "Checks available stock for a specific product by color and size. Returns product image if available.",
  {
    product_id: z.number().describe("Product ID"),
    color: z.string().optional().describe("Color name (optional)"),
    size: z.string().optional().describe("Specific size (optional)"),
  },
  async ({ product_id, color, size }) => {
    try {
      const { stock, product } = await ProductService.getStock(
        product_id,
        color,
        size
      );

      // Check if there's any stock available
      const hasStock = stock.some(
        (s) => s.quantity_showroom + s.quantity_store_1 > 0
      );

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                product_id,
                product_name: product?.title,
                product_code: product?.code,
                price: product?.price,
                has_stock: hasStock,
                stock: stock.map((s) => ({
                  color: s.color_name,
                  size: s.size_name,
                  showroom_quantity: s.quantity_showroom,
                  warehouse_quantity: s.quantity_store_1,
                  total: s.quantity_showroom + s.quantity_store_1,
                })),
                image_url:
                  hasStock && product?.images && product.images.length > 0
                    ? product.images[0].url
                    : null,
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

server.tool(
  "add_product_to_cart",
  `Prepares a product to add to the order/cart.
  The customer provides:
  - Product code OR product name
  - Color name
  - Size (specific size like "2", "4", "6" etc.) OR "curva_completa" for all sizes
  - Quantity per size
  
  Returns the prepared item(s) with IDs ready to use in create_order.
  If "curva_completa" is selected, returns one item per available size.`,
  {
    product_code: z.string().optional().describe("Product code (if known)"),
    product_name: z
      .string()
      .optional()
      .describe("Product name or search term (if code is not known)"),
    color: z.string().describe("Color name (e.g., 'Blanco', 'Negro', 'Rosa')"),
    size: z
      .string()
      .describe(
        "Specific size (e.g., '2', '4', '6', 'S', 'M') OR 'curva_completa' for all available sizes"
      ),
    quantity: z
      .number()
      .describe("Quantity per size (applied to each size if curva_completa)"),
  },
  async ({ product_code, product_name, color, size, quantity }) => {
    try {
      // Find the product
      let product = null;

      if (product_code) {
        const products = await ProductService.searchProducts({
          code: product_code,
          limit: 1,
        });
        product = products[0] || null;
      }

      if (!product && product_name) {
        const products = await ProductService.searchProducts({
          search: product_name,
          limit: 5,
        });
        if (products.length === 1) {
          product = products[0];
        } else if (products.length > 1) {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  {
                    success: false,
                    error: "multiple_products_found",
                    message:
                      "Multiple products found. Please ask the customer to specify the product code.",
                    products_found: products.map((p) => ({
                      id: p.id,
                      code: p.code,
                      name: p.title,
                      sizes: p.sizes?.map((s) => s.name) || [],
                      colors: p.colors?.map((c) => c.name) || [],
                    })),
                  },
                  null,
                  2
                ),
              },
            ],
          };
        }
      }

      if (!product) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                success: false,
                error: "product_not_found",
                message: "Product not found. Ask the customer to verify the code or name.",
              }),
            },
          ],
        };
      }

      // Find the color
      const colorEntity = await ProductService.getColorByName(color);
      if (!colorEntity) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                success: false,
                error: "color_not_found",
                message: `Color "${color}" not found. Available colors for this product: ${
                  product.colors?.map((c) => c.name).join(", ") || "none"
                }`,
                available_colors: product.colors?.map((c) => c.name) || [],
              }),
            },
          ],
        };
      }

      // Check if product has this color
      const productHasColor = product.colors?.some(
        (c) => c.name.toLowerCase() === colorEntity.name.toLowerCase()
      );
      if (!productHasColor) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                success: false,
                error: "color_not_available",
                message: `Color "${color}" is not available for this product.`,
                available_colors: product.colors?.map((c) => c.name) || [],
              }),
            },
          ],
        };
      }

      // Handle curva_completa (all sizes)
      const isCurvaCompleta = size.toLowerCase() === "curva_completa";
      const items = [];

      if (isCurvaCompleta) {
        // Add item for each available size
        const productSizes = product.sizes || [];
        if (productSizes.length === 0) {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  success: false,
                  error: "no_sizes_available",
                  message: "This product has no sizes defined.",
                }),
              },
            ],
          };
        }

        for (const productSize of productSizes) {
          // Check stock for this combination
          const { stock } = await ProductService.getStock(
            product.id,
            colorEntity.name,
            productSize.name
          );
          const totalStock = stock.reduce(
            (sum, s) => sum + s.quantity_showroom + s.quantity_store_1,
            0
          );

          items.push({
            product_id: parseInt(product.id),
            product_code: product.code,
            product_name: product.title,
            color_id: parseInt(colorEntity.id),
            color_name: colorEntity.name,
            size_id: parseInt(productSize.id),
            size_name: productSize.name,
            quantity,
            stock_available: totalStock,
            has_stock: totalStock >= quantity,
          });
        }
      } else {
        // Find specific size
        const sizeEntity = await ProductService.getSizeByName(size);
        if (!sizeEntity) {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  success: false,
                  error: "size_not_found",
                  message: `Size "${size}" not found. Available sizes for this product: ${
                    product.sizes?.map((s) => s.name).join(", ") || "none"
                  }`,
                  available_sizes: product.sizes?.map((s) => s.name) || [],
                }),
              },
            ],
          };
        }

        // Check if product has this size
        const productHasSize = product.sizes?.some(
          (s) => s.name === sizeEntity.name
        );
        if (!productHasSize) {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  success: false,
                  error: "size_not_available",
                  message: `Size "${size}" is not available for this product.`,
                  available_sizes: product.sizes?.map((s) => s.name) || [],
                }),
              },
            ],
          };
        }

        // Check stock
        const { stock } = await ProductService.getStock(
          product.id,
          colorEntity.name,
          sizeEntity.name
        );
        const totalStock = stock.reduce(
          (sum, s) => sum + s.quantity_showroom + s.quantity_store_1,
          0
        );

        items.push({
          product_id: parseInt(product.id),
          product_code: product.code,
          product_name: product.title,
          color_id: parseInt(colorEntity.id),
          color_name: colorEntity.name,
          size_id: parseInt(sizeEntity.id),
          size_name: sizeEntity.name,
          quantity,
          stock_available: totalStock,
          has_stock: totalStock >= quantity,
        });
      }

      // Check if any items have insufficient stock
      const itemsWithoutStock = items.filter((i) => !i.has_stock);
      const itemsWithStock = items.filter((i) => i.has_stock);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                success: true,
                product: {
                  id: product.id,
                  code: product.code,
                  name: product.title,
                  unit_price: product.price,
                  discount: product.discount,
                  discount_type: product.discount_type,
                },
                is_curva_completa: isCurvaCompleta,
                items_ready_for_order: itemsWithStock.map((i) => ({
                  product_id: i.product_id,
                  color_id: i.color_id,
                  size_id: i.size_id,
                  quantity: i.quantity,
                })),
                items_detail: items,
                total_items: items.length,
                items_with_stock: itemsWithStock.length,
                items_without_stock: itemsWithoutStock.length,
                stock_warning:
                  itemsWithoutStock.length > 0
                    ? `${itemsWithoutStock.length} size(s) have insufficient stock: ${itemsWithoutStock
                        .map((i) => `${i.size_name} (need ${i.quantity}, have ${i.stock_available})`)
                        .join(", ")}`
                    : null,
                next_step:
                  "Use these items in create_order when the customer is ready to confirm the order.",
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

server.tool(
  "create_order",
  `Creates a new order for a customer. 
  Requires the customer to be identified beforehand.
  Items must include product_id, color_id, size_id and quantity.`,
  {
    customer_id: z
      .number()
      .optional()
      .describe("Customer ID (from customers registry)"),
    user_id: z
      .number()
      .optional()
      .describe("User ID (if they have a system account)"),
    items: z
      .array(
        z.object({
          product_id: z.number().describe("Product ID"),
          color_id: z.number().describe("Color ID"),
          size_id: z.number().describe("Size ID"),
          quantity: z.number().describe("Number of units"),
        })
      )
      .describe("List of order items"),
    delivery_type: z
      .enum(["Retiro", "Envío"])
      .describe("Delivery type: Pickup or Shipping"),
    notes: z.string().optional().describe("Additional customer notes"),
  },
  async ({ customer_id, user_id, items, delivery_type, notes }) => {
    try {
      const order = await OrderService.createOrder({
        customerId: customer_id,
        userId: user_id,
        items: items.map((i) => ({
          product_id: i.product_id,
          color_id: i.color_id,
          size_id: i.size_id,
          quantity: i.quantity,
        })),
        deliveryType: delivery_type,
        notes,
        orderType: "WhatsApp",
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                success: true,
                message: "Order created successfully!",
                order: {
                  id: order.id,
                  uuid: order.uuid,
                  total_price: order.price,
                  delivery_type: order.type_delivery,
                  status: "Pending preparation",
                },
                customer_message: `Your order #${order.id} has been created. Total: $${order.price}. We'll notify you when it's ready.`,
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

server.tool(
  "check_order_status",
  `Checks order status. 
  Can search by order ID, UUID, or by customer phone to see their recent orders.`,
  {
    order_id: z.number().optional().describe("Numeric order ID"),
    order_uuid: z.string().optional().describe("Order UUID"),
    customer_phone: z
      .string()
      .optional()
      .describe("Customer phone to see their orders"),
  },
  async ({ order_id, order_uuid, customer_phone }) => {
    try {
      let orders;

      if (order_id || order_uuid) {
        const order = await OrderService.getOrderStatus(order_id, order_uuid);
        orders = order ? [order] : [];
      } else if (customer_phone) {
        orders = await OrderService.getOrdersByPhone(customer_phone);
      } else {
        throw new Error("Must provide order_id, order_uuid or customer_phone");
      }

      if (!orders || orders.length === 0) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                found: false,
                message: "No orders found",
              }),
            },
          ],
        };
      }

      const formattedOrders = orders.map((o) =>
        OrderService.formatOrderStatus(o)
      );

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                count: formattedOrders.length,
                orders: formattedOrders,
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

// ============================================
// FAQ TOOLS
// ============================================

server.tool(
  "get_faqs",
  "Gets all frequently asked questions from the system to answer customer queries.",
  {},
  async () => {
    try {
      const faqs = await FaqService.getAllFaqs();

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                count: faqs.length,
                faqs: faqs.map((f) => ({
                  question: f.title,
                  answer: f.content,
                })),
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

server.tool(
  "search_faq",
  "Searches FAQs by keywords to find relevant answers to customer queries.",
  {
    query: z.string().describe("Keywords or customer question"),
  },
  async ({ query }) => {
    try {
      const faqs = await FaqService.searchFaq(query);

      if (faqs.length === 0) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                found: false,
                message: "No information found about that query in the FAQs",
                suggestion:
                  "You can rephrase the question or consult with an advisor",
              }),
            },
          ],
        };
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                count: faqs.length,
                results: faqs.map((f) => ({
                  question: f.title,
                  answer: f.content,
                  relevance: f.score,
                })),
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

// ============================================
// CATALOG TOOLS (Categories, Lines, Colors, Sizes)
// ============================================

server.tool(
  "get_categories",
  `Gets all product categories available in the store.
  Use this to show customers what types of products are available.
  Categories can have parent-child relationships and be filtered by season.`,
  {
    active_only: z
      .boolean()
      .optional()
      .default(true)
      .describe("Only return active categories (default: true)"),
  },
  async ({ active_only }) => {
    try {
      const categories = await CatalogService.getCategories(active_only);

      // Group by parent/child relationship
      const parentCategories = categories.filter((c) => !c.parent);
      const formattedCategories = parentCategories.map((parent) => ({
        id: parent.id,
        name: parent.name,
        slug: parent.slug,
        season: parent.parent_season || "Ambas",
        subcategories: parent.children || [],
      }));

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                count: categories.length,
                categories: formattedCategories,
                all_categories: categories.map((c) => ({
                  id: c.id,
                  name: c.name,
                  slug: c.slug,
                })),
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

server.tool(
  "get_lines",
  `Gets all product lines (age ranges) available.
  Lines represent age groups: New Born, Babies, Kids, Teens.
  Each line has specific sizes associated with it.
  Use this to help customers find products for specific age ranges.`,
  {
    active_only: z
      .boolean()
      .optional()
      .default(true)
      .describe("Only return active lines (default: true)"),
  },
  async ({ active_only }) => {
    try {
      const lines = await CatalogService.getLines(active_only);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                count: lines.length,
                lines: lines.map((l) => ({
                  id: l.id,
                  name: l.name,
                  slug: l.slug,
                  description: l.description,
                  available_sizes: l.sizes?.map((s) => s.name) || [],
                })),
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

server.tool(
  "get_product_options",
  `Gets available colors and sizes for a specific product.
  Use this when customer asks about available options for a product.
  Returns the colors and sizes that the product comes in.`,
  {
    product_id: z.number().describe("Product ID to get options for"),
  },
  async ({ product_id }) => {
    try {
      const options = await CatalogService.getProductColorsAndSizes(product_id);

      if (!options) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                found: false,
                message: "Product not found",
              }),
            },
          ],
        };
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                product_id,
                available_colors: options.colors.map((c) => ({
                  id: c.id,
                  name: c.name,
                })),
                available_sizes: options.sizes.map((s) => ({
                  id: s.id,
                  name: s.name,
                })),
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

// ============================================
// BUSINESS INFO TOOLS (Prices, Banks, Places, Shop Status)
// ============================================

server.tool(
  "get_prices_config",
  `Gets pricing configuration: shipping costs, discounts, and surcharges.
  Use this to answer questions about:
  - Shipping cost
  - Cash payment discount
  - Card payment surcharge
  - Volume/curve discount and minimum amount`,
  {},
  async () => {
    try {
      const pricesInfo = await BusinessService.getPricesInfo();

      const formatCurrency = (amount: number | null) =>
        amount !== null
          ? new Intl.NumberFormat("es-AR", {
              style: "currency",
              currency: "ARS",
              minimumFractionDigits: 0,
            }).format(amount)
          : "No configurado";

      const formatPercent = (amount: number | null) =>
        amount !== null ? `${amount}%` : "No configurado";

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                shipping: {
                  cost: pricesInfo.shipping_cost,
                  formatted: formatCurrency(pricesInfo.shipping_cost),
                },
                cash_discount: {
                  percent: pricesInfo.cash_discount_percent,
                  formatted: formatPercent(pricesInfo.cash_discount_percent),
                  description: pricesInfo.cash_discount_percent
                    ? `${pricesInfo.cash_discount_percent}% de descuento pagando en efectivo`
                    : null,
                },
                card_surcharge: {
                  percent: pricesInfo.card_surcharge_percent,
                  formatted: formatPercent(pricesInfo.card_surcharge_percent),
                  description: pricesInfo.card_surcharge_percent
                    ? `${pricesInfo.card_surcharge_percent}% de recargo con tarjeta`
                    : null,
                },
                curve_discount: {
                  percent: pricesInfo.curve_discount_percent,
                  minimum_amount: pricesInfo.curve_minimum_amount,
                  formatted_minimum: formatCurrency(pricesInfo.curve_minimum_amount),
                  description:
                    pricesInfo.curve_discount_percent && pricesInfo.curve_minimum_amount
                      ? `${pricesInfo.curve_discount_percent}% de descuento en compras mayores a ${formatCurrency(pricesInfo.curve_minimum_amount)}`
                      : null,
                },
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

server.tool(
  "get_bank_accounts",
  `Gets bank account information for payments via transfer.
  Returns CBU/CVU, alias, owner name and CUIT for each active account.
  Use this when customer asks where to transfer money or payment details.`,
  {},
  async () => {
    try {
      const accounts = await BusinessService.getBankAccounts(true);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                count: accounts.length,
                accounts: accounts.map((a) => ({
                  bank: a.name,
                  owner: a.owner,
                  cuit: a.cuit,
                  type: a.type_account.toUpperCase(),
                  number: a.account,
                  alias: a.alias,
                })),
                message:
                  accounts.length > 0
                    ? "Puede transferir a cualquiera de estas cuentas"
                    : "No hay cuentas bancarias configuradas",
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

server.tool(
  "get_physical_places",
  `Gets all physical locations (showroom, pickup points).
  Returns name, address and identifier for each location.
  Use this when customer asks about pickup locations or store address.`,
  {},
  async () => {
    try {
      const places = await BusinessService.getPhysicalPlaces();

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                count: places.length,
                places: places.map((p) => ({
                  id: p.id,
                  name: p.name,
                  address: p.address,
                  key: p.key,
                })),
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

server.tool(
  "check_shop_status",
  `Checks if the online shop is currently active/open.
  Use this to inform customers if the store is temporarily closed
  or not accepting orders at the moment.`,
  {},
  async () => {
    try {
      const state = await BusinessService.getShopState();

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                is_open: state.active,
                status: state.active ? "ABIERTO" : "CERRADO",
                message: state.active
                  ? "La tienda está abierta y recibiendo pedidos"
                  : "La tienda está temporalmente cerrada. Por favor intente más tarde.",
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

// ============================================
// WHATSAPP MEDIA TOOLS
// ============================================

server.tool(
  "send_product_image",
  `Sends a product image with price to the customer via WhatsApp.
  Use this when customer wants to see a product visually.
  The image will be sent with the product name and price as caption.`,
  {
    phone: z.string().describe("Customer WhatsApp phone number"),
    product_id: z.number().describe("Product ID to send"),
  },
  async ({ phone, product_id }) => {
    try {
      const result = await WhatsAppService.sendProduct(phone, product_id);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                success: result.success,
                message: result.success
                  ? "Imagen del producto enviada correctamente"
                  : "Error al enviar la imagen",
                details: result,
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

server.tool(
  "send_multiple_product_images",
  `Sends multiple product images to the customer via WhatsApp.
  Use this when customer wants to see several products at once.
  Images are sent with a 1 second delay between each to avoid rate limiting.`,
  {
    phone: z.string().describe("Customer WhatsApp phone number"),
    product_ids: z
      .array(z.number())
      .describe("Array of product IDs to send"),
  },
  async ({ phone, product_ids }) => {
    try {
      const result = await WhatsAppService.sendProducts(phone, product_ids);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                success: result.success,
                message: result.message,
                products_sent: result.data?.filter((d) => d.success).length || 0,
                products_failed: result.data?.filter((d) => !d.success).length || 0,
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

server.tool(
  "send_order_images",
  `Sends all product images from an order to the customer via WhatsApp.
  Use this when customer wants to see the products in their order.
  Each product is sent with its color, size, quantity and price.`,
  {
    phone: z.string().describe("Customer WhatsApp phone number"),
    order_id: z.number().describe("Order ID to send products from"),
  },
  async ({ phone, order_id }) => {
    try {
      const result = await WhatsAppService.sendOrderDetails(phone, order_id);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                success: result.success,
                message: result.message,
                items_sent: result.data?.filter((d) => d.success).length || 0,
                items_failed: result.data?.filter((d) => !d.success).length || 0,
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

// ============================================
// MEDIUM PRIORITY TOOLS - Product Filters
// ============================================

server.tool(
  "get_products_by_category",
  `Gets products filtered by a specific category.
  Use this when customer asks for products of a specific type (pants, shirts, etc.)
  Requires the category ID from get_categories.`,
  {
    category_id: z.number().describe("Category ID to filter by"),
    page: z.number().optional().default(1).describe("Page number (default: 1)"),
    limit: z.number().optional().default(10).describe("Products per page (default: 10)"),
  },
  async ({ category_id, page, limit }) => {
    try {
      const products = await ProductService.getProductsByCategory(
        category_id,
        page,
        limit
      );

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                count: products.length,
                page,
                products: products.map((p) => ({
                  id: p.id,
                  code: p.code,
                  name: p.title,
                  price: p.price,
                  discount: p.discount,
                  available: !p.sold_out,
                })),
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

server.tool(
  "get_products_by_line",
  `Gets products filtered by a specific line (age range).
  Lines: New Born, Babies, Kids, Teens.
  Use this when customer asks for products for a specific age.
  Requires the line ID from get_lines.`,
  {
    line_id: z.number().describe("Line ID to filter by"),
    page: z.number().optional().default(1).describe("Page number (default: 1)"),
    limit: z.number().optional().default(10).describe("Products per page (default: 10)"),
  },
  async ({ line_id, page, limit }) => {
    try {
      const products = await ProductService.getProductsByLine(line_id, page, limit);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                count: products.length,
                page,
                products: products.map((p) => ({
                  id: p.id,
                  code: p.code,
                  name: p.title,
                  price: p.price,
                  line: p.line?.name,
                  sizes: p.sizes?.map((s) => s.name) || [],
                })),
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

server.tool(
  "get_products_by_season",
  `Gets products filtered by season (Winter/Summer).
  Use this when customer asks for seasonal products.
  Requires the season ID.`,
  {
    season_id: z.number().describe("Season ID to filter by"),
    page: z.number().optional().default(1).describe("Page number (default: 1)"),
    limit: z.number().optional().default(10).describe("Products per page (default: 10)"),
  },
  async ({ season_id, page, limit }) => {
    try {
      const products = await ProductService.getProductsBySeason(
        season_id,
        page,
        limit
      );

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                count: products.length,
                page,
                products: products.map((p) => ({
                  id: p.id,
                  code: p.code,
                  name: p.title,
                  price: p.price,
                  available: !p.sold_out,
                })),
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

server.tool(
  "get_products_on_sale",
  `Gets products that are currently on sale with active discounts.
  Use this when customer asks about offers, promotions or discounts.`,
  {
    page: z.number().optional().default(1).describe("Page number (default: 1)"),
    limit: z.number().optional().default(10).describe("Products per page (default: 10)"),
  },
  async ({ page, limit }) => {
    try {
      const products = await ProductService.getProductsOnSale(page, limit);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                count: products.length,
                page,
                message:
                  products.length > 0
                    ? `Found ${products.length} products on sale`
                    : "No products on sale at the moment",
                products: products.map((p) => ({
                  id: p.id,
                  code: p.code,
                  name: p.title,
                  original_price: p.price,
                  discount: p.discount,
                  discount_type: p.discount_type,
                  available: !p.sold_out,
                })),
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

server.tool(
  "get_new_arrivals",
  `Gets the newest products added to the store.
  Use this when customer asks about new arrivals, latest products or what's new.`,
  {
    page: z.number().optional().default(1).describe("Page number (default: 1)"),
    limit: z.number().optional().default(10).describe("Products per page (default: 10)"),
  },
  async ({ page, limit }) => {
    try {
      const products = await ProductService.getNewArrivals(page, limit);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                count: products.length,
                page,
                products: products.map((p) => ({
                  id: p.id,
                  code: p.code,
                  name: p.title,
                  price: p.price,
                  categories: p.categories?.map((c) => c.name) || [],
                  available: !p.sold_out,
                })),
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

// ============================================
// MEDIUM PRIORITY TOOLS - Order & Customer Management
// ============================================

server.tool(
  "cancel_order",
  `Cancels an existing order.
  Can only cancel orders that are not finalized/delivered.
  Use this when customer wants to cancel their order.`,
  {
    order_id: z.number().describe("Order ID to cancel"),
    reason: z.string().optional().describe("Reason for cancellation"),
  },
  async ({ order_id, reason }) => {
    try {
      const result = await OrderService.cancelOrder(order_id, reason);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                success: result.success,
                message: result.message,
                customer_message: result.success
                  ? `Su pedido #${order_id} ha sido cancelado correctamente.`
                  : result.message,
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

server.tool(
  "get_order_history",
  `Gets the complete order history for a customer.
  Use this when customer asks about their previous orders or purchase history.`,
  {
    customer_id: z.number().describe("Customer ID to get history for"),
    page: z.number().optional().default(1).describe("Page number (default: 1)"),
    limit: z.number().optional().default(10).describe("Orders per page (default: 10)"),
  },
  async ({ customer_id, page, limit }) => {
    try {
      const orders = await OrderService.getCustomerOrderHistory(
        customer_id,
        page,
        limit
      );

      const formattedOrders = orders.map((o) =>
        OrderService.formatOrderStatus(o)
      );

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                count: formattedOrders.length,
                page,
                orders: formattedOrders.map((o) => ({
                  id: o.id,
                  date: o.date,
                  status: o.status,
                  total: o.total_price,
                  items_count: o.items.length,
                })),
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

server.tool(
  "update_customer",
  `Updates customer information.
  Use this when customer wants to change their address, phone, transport preference, etc.
  Only provided fields will be updated.`,
  {
    customer_id: z.number().describe("Customer ID to update"),
    name: z.string().optional().describe("Contact name"),
    business_name: z.string().optional().describe("Business name"),
    phone: z.string().optional().describe("New phone number"),
    email: z.string().optional().describe("New email"),
    province: z.string().optional().describe("Province"),
    location: z.string().optional().describe("City/Location"),
    address: z.string().optional().describe("Full address"),
    transport: z.string().optional().describe("Preferred shipping transport"),
  },
  async ({ customer_id, ...updates }) => {
    try {
      // Filter out undefined values
      const cleanUpdates = Object.fromEntries(
        Object.entries(updates).filter(([_, v]) => v !== undefined)
      );

      if (Object.keys(cleanUpdates).length === 0) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                success: false,
                message: "No fields provided to update",
              }),
            },
          ],
        };
      }

      const result = await CustomerService.updateCustomer(customer_id, cleanUpdates);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                success: result.success,
                message: result.message,
                updated_fields: Object.keys(cleanUpdates),
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

// ============================================
// LOW PRIORITY: CART MANAGEMENT
// ============================================

server.tool(
  "get_customer_cart",
  `Gets the current shopping cart for a customer.
  Returns the cart with all items, quantities, and total price.
  Use this when customer wants to see what's in their cart.`,
  {
    user_id: z.number().describe("Customer's user ID"),
  },
  async ({ user_id }) => {
    try {
      const cart = await CartService.getCartByUser(user_id);

      if (!cart) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                found: false,
                message: "No cart found for this customer. Create one when they add their first item.",
              }),
            },
          ],
        };
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                found: true,
                cart: {
                  id: cart.id,
                  total_price: cart.price,
                  items: cart.items.map((item: CartItem) => ({
                    id: item.id,
                    product_name: item.product?.title || "Unknown",
                    product_code: item.product?.code,
                    color: item.color?.name,
                    size: item.size?.name,
                    quantity: item.quantity,
                    unit_price: item.product?.price || 0,
                    subtotal: item.subtotal,
                  })),
                  items_count: cart.items.length,
                },
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

server.tool(
  "add_to_cart",
  `Adds a product to the customer's cart.
  Creates a new cart if the customer doesn't have one.
  Validates stock availability before adding.
  Use this when customer wants to add an item to their cart.`,
  {
    user_id: z.number().describe("Customer's user ID"),
    product_id: z.number().describe("Product ID to add"),
    color_id: z.number().describe("Selected color ID"),
    size_id: z.number().describe("Selected size ID"),
    quantity: z.number().min(1).describe("Quantity to add"),
  },
  async ({ user_id, product_id, color_id, size_id, quantity }) => {
    try {
      // Get or create cart
      let cart = await CartService.getCartByUser(user_id);
      let cartId: string;

      if (!cart) {
        const newCart = await CartService.createCart(user_id);
        cartId = newCart.id;
      } else {
        cartId = cart.id;
      }

      // Add item to cart
      const result = await CartService.addItem(
        cartId,
        product_id,
        color_id,
        size_id,
        quantity
      );

      if (!result.success) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                success: false,
                error: result.message,
                suggestion: "Please try with a lower quantity or choose a different color/size combination",
              }),
            },
          ],
        };
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                success: true,
                message: "Product added to cart",
                cart_id: cartId,
                item_id: result.itemId,
                new_total: result.newTotal,
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

server.tool(
  "update_cart_item",
  `Updates the quantity of an item in the cart.
  Set quantity to 0 to remove the item.
  Use this when customer wants to change the quantity of an item in their cart.`,
  {
    item_id: z.number().describe("Cart item ID to update"),
    quantity: z.number().min(0).describe("New quantity (0 to remove)"),
  },
  async ({ item_id, quantity }) => {
    try {
      if (quantity === 0) {
        const removeResult = await CartService.removeItem(item_id);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                success: removeResult.success,
                message: removeResult.message,
              }),
            },
          ],
        };
      }

      const result = await CartService.updateItemQuantity(item_id, quantity);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                success: result.success,
                message: result.message,
                new_quantity: quantity,
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

server.tool(
  "clear_cart",
  `Clears all items from a customer's cart.
  Use this when customer wants to start fresh or cancel their selection.`,
  {
    cart_id: z.number().describe("Cart ID to clear"),
  },
  async ({ cart_id }) => {
    try {
      await CartService.clearCart(cart_id);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              success: true,
              message: "Cart cleared successfully",
            }),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

// ============================================
// LOW PRIORITY: SOCIAL NETWORKS
// ============================================

server.tool(
  "get_social_networks",
  `Gets all social network links for Little Manny.
  Use this when customer asks for Instagram, TikTok, Facebook, etc.`,
  {},
  async () => {
    try {
      const networks = await BusinessService.getSocialNetworks();

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                networks: networks.map((n) => ({
                  name: n.name,
                  url: n.link,
                  icon: n.icon,
                })),
                message: "Here are our social networks where you can see more products and news!",
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

// ============================================
// LOW PRIORITY: SIZE CHART
// ============================================

server.tool(
  "get_size_chart",
  `Gets the size chart for a specific line (age group).
  Use this when customer asks what sizes are available for a specific age range.
  Lines typically represent age groups like "0-1 year", "2-4 years", etc.`,
  {
    line_id: z.number().describe("Line ID to get size chart for"),
  },
  async ({ line_id }) => {
    try {
      const chart = await CatalogService.getSizeChartByLine(line_id);

      if (!chart) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                found: false,
                message: "Line not found",
              }),
            },
          ],
        };
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                found: true,
                line: chart.line.name,
                description: chart.line.description,
                available_sizes: chart.sizes.map((s) => s.name),
                sizes_count: chart.sizes.length,
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

// ============================================
// LOW PRIORITY: SHIPPING CALCULATOR
// ============================================

server.tool(
  "calculate_shipping_estimate",
  `Provides shipping information and estimates.
  NOTE: Actual shipping costs depend on transport company rates.
  This tool provides guidance based on store configuration.`,
  {
    province: z.string().describe("Destination province"),
    estimated_weight_kg: z.number().optional().describe("Estimated package weight in kg"),
  },
  async ({ province, estimated_weight_kg }) => {
    try {
      const pricesConfig = await BusinessService.getPricesConfig();

      // Find shipping base if available
      const shippingBase = pricesConfig.find((p) => p.type === "envio")?.amount;

      // Build response based on available config
      const response: Record<string, unknown> = {
        destination: province,
        shipping_info: {
          message: "Shipping cost varies by transport company. We work with multiple carriers.",
          options: [
            "Pickup at showroom (free)",
            "Shipping via transport to your province",
          ],
        },
      };

      if (shippingBase) {
        response.estimated_base_cost = shippingBase;
        response.note = "This is a base estimate. Actual cost will be confirmed at checkout.";
      }

      if (estimated_weight_kg) {
        response.estimated_weight = `${estimated_weight_kg} kg`;
      }

      response.recommendation =
        "For accurate shipping cost, please provide your full address when placing the order. We'll confirm the exact amount based on the transport company rates.";

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(response, null, 2),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: (error as Error).message }),
          },
        ],
        isError: true,
      };
    }
  }
);

// ============================================
// RESOURCES (Contextual information)
// ============================================

server.resource("business_info", "littlemanny://info/business", async () => ({
  contents: [
    {
      uri: "littlemanny://info/business",
      mimeType: "text/plain",
      text: `
Little Manny - Wholesale Children's Clothing

GENERAL INFORMATION:
- We are a wholesale children's clothing store
- We sell exclusively to merchants/resellers
- We have a physical showroom and online sales

DELIVERY TYPES:
- Pickup: Customer picks up at our showroom
- Shipping: We dispatch via transport nationwide

PAYMENT METHODS:
- Cash
- Bank transfer
- Checks (with collection date)

SALES CHANNELS:
- Physical showroom
- WhatsApp
- Instagram
- TikTok
- Online Store

REQUIREMENTS TO BUY:
- Be a merchant/reseller
- Have CUIT
- Complete customer registration

WHATSAPP CUSTOMER SERVICE FLOW:
1. Identify customer by phone number
2. If not registered, ask for DNI/CUIT to search
3. If doesn't exist, request data to register them
4. Once identified, they can browse products, place orders or check order status
      `,
    },
  ],
}));

// ============================================
// START SERVER
// ============================================

async function main(): Promise<void> {
  try {
    console.error("🚀 Starting Little Manny MCP server...");

    // Start stdio transport
    const transport = new StdioServerTransport();
    await server.connect(transport);

    console.error("✅ Little Manny MCP server started successfully");
    console.error("📱 Ready to handle WhatsApp queries");
  } catch (error) {
    console.error("❌ Error starting server:", error);
    process.exit(1);
  }
}

main();
