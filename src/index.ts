#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { CustomerService } from "./services/customer.service.js";
import { FaqService } from "./services/faq.service.js";
import { OrderService } from "./services/order.service.js";
import { ProductService } from "./services/product.service.js";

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
