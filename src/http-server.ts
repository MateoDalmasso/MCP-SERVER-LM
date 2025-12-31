#!/usr/bin/env node
/**
 * HTTP Server Wrapper for MCP Tools
 * 
 * Este servidor expone todos los tools del MCP Server como endpoints REST
 * para que puedan ser consumidos por n8n, aplicaciones web, u otros servicios.
 * 
 * Endpoints:
 * - GET  /api/health          → Health check
 * - GET  /api/tools           → Lista todos los tools disponibles
 * - POST /api/tools/:toolName → Ejecuta un tool específico
 * - POST /api/chat            → Endpoint para integración con IA (futuro)
 */

import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

// Import all services
import { CustomerService } from "./services/customer.service.js";
import { ProductService } from "./services/product.service.js";
import { OrderService } from "./services/order.service.js";
import { CatalogService } from "./services/catalog.service.js";
import { BusinessService } from "./services/business.service.js";
import { CartService } from "./services/cart.service.js";
import { FaqService } from "./services/faq.service.js";
import { WhatsAppService } from "./services/whatsapp.service.js";

const app = express();
const PORT = process.env.HTTP_PORT || 3001;

// ============================================
// MIDDLEWARE
// ============================================

app.use(cors());
app.use(express.json());

// Request logging middleware
app.use((req: Request, _res: Response, next: NextFunction) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// ============================================
// TOOLS DEFINITION
// ============================================

interface ToolDefinition {
  name: string;
  description: string;
  category: string;
  parameters: {
    name: string;
    type: string;
    required: boolean;
    description: string;
  }[];
  handler: (params: Record<string, unknown>) => Promise<unknown>;
}

const tools: ToolDefinition[] = [
  // ==========================================
  // CUSTOMER TOOLS
  // ==========================================
  {
    name: "identify_whatsapp_customer",
    description: "Identifica un cliente por su número de WhatsApp o documento (DNI/CUIT)",
    category: "customers",
    parameters: [
      { name: "phone", type: "string", required: true, description: "Número de WhatsApp del cliente" },
      { name: "document", type: "string", required: false, description: "DNI o CUIT del cliente" },
    ],
    handler: async (params) => {
      return CustomerService.identifyCustomer({
        phone: params.phone as string,
        document: params.document as string | undefined,
      });
    },
  },
  {
    name: "find_customer",
    description: "Busca un cliente por teléfono, email o CUIT",
    category: "customers",
    parameters: [
      { name: "phone", type: "string", required: false, description: "Teléfono del cliente" },
      { name: "email", type: "string", required: false, description: "Email del cliente" },
      { name: "cuit", type: "string", required: false, description: "CUIT del cliente" },
    ],
    handler: async (params) => {
      return CustomerService.findCustomer({
        telefono: params.phone as string | undefined,
        email: params.email as string | undefined,
        cuit: params.cuit as string | undefined,
      });
    },
  },
  {
    name: "create_customer",
    description: "Crea un nuevo cliente mayorista",
    category: "customers",
    parameters: [
      { name: "name", type: "string", required: false, description: "Nombre de contacto" },
      { name: "business_name", type: "string", required: true, description: "Razón social" },
      { name: "cuit", type: "string", required: true, description: "CUIT del cliente" },
      { name: "phone", type: "string", required: true, description: "Teléfono" },
      { name: "email", type: "string", required: true, description: "Email" },
      { name: "province", type: "string", required: true, description: "Provincia" },
      { name: "location", type: "string", required: true, description: "Ciudad/Localidad" },
      { name: "address", type: "string", required: false, description: "Dirección completa" },
      { name: "transport", type: "string", required: false, description: "Transporte preferido" },
      { name: "bill_type", type: "string", required: true, description: "Tipo de factura: A o B" },
      { name: "tax_condition", type: "string", required: true, description: "Condición fiscal" },
    ],
    handler: async (params) => {
      return CustomerService.createCustomer({
        name: (params.name as string) || "",
        business_name: params.business_name as string,
        cuit: params.cuit as string,
        phone: params.phone as string,
        email: params.email as string,
        province: params.province as string,
        location: params.location as string,
        address: (params.address as string) || "",
        transport: (params.transport as string) || "",
        bill_type: params.bill_type as "A" | "B",
        condition: params.tax_condition as "Responsable inscripto" | "Monotributista" | "Consumidor final",
      });
    },
  },
  {
    name: "update_customer",
    description: "Actualiza los datos de un cliente",
    category: "customers",
    parameters: [
      { name: "customer_id", type: "number", required: true, description: "ID del cliente" },
      { name: "name", type: "string", required: false, description: "Nombre de contacto" },
      { name: "business_name", type: "string", required: false, description: "Razón social" },
      { name: "phone", type: "string", required: false, description: "Teléfono" },
      { name: "email", type: "string", required: false, description: "Email" },
      { name: "province", type: "string", required: false, description: "Provincia" },
      { name: "location", type: "string", required: false, description: "Ciudad" },
      { name: "address", type: "string", required: false, description: "Dirección" },
      { name: "transport", type: "string", required: false, description: "Transporte preferido" },
    ],
    handler: async (params) => {
      const updates: Record<string, unknown> = {};
      ["name", "business_name", "phone", "email", "province", "location", "address", "transport"].forEach((key) => {
        if (params[key] !== undefined) updates[key] = params[key];
      });
      return CustomerService.updateCustomer(params.customer_id as number, updates);
    },
  },

  // ==========================================
  // PRODUCT TOOLS
  // ==========================================
  {
    name: "search_products",
    description: "Busca productos por nombre, código o categoría",
    category: "products",
    parameters: [
      { name: "search", type: "string", required: false, description: "Término de búsqueda" },
      { name: "code", type: "string", required: false, description: "Código del producto" },
      { name: "category", type: "string", required: false, description: "Nombre de categoría" },
      { name: "limit", type: "number", required: false, description: "Límite de resultados (default: 10)" },
    ],
    handler: async (params) => {
      return ProductService.searchProducts({
        search: params.search as string | undefined,
        code: params.code as string | undefined,
        category: params.category as string | undefined,
        limit: (params.limit as number) || 10,
      });
    },
  },
  {
    name: "get_product_details",
    description: "Obtiene los detalles completos de un producto",
    category: "products",
    parameters: [
      { name: "product_id", type: "number", required: true, description: "ID del producto" },
    ],
    handler: async (params) => {
      return ProductService.getProductById(params.product_id as number);
    },
  },
  {
    name: "check_stock",
    description: "Verifica el stock de un producto por color y talle",
    category: "products",
    parameters: [
      { name: "product_id", type: "number", required: true, description: "ID del producto" },
      { name: "color", type: "string", required: false, description: "Nombre del color" },
      { name: "size", type: "string", required: false, description: "Talle" },
    ],
    handler: async (params) => {
      return ProductService.getStock(
        params.product_id as number,
        params.color as string | undefined,
        params.size as string | undefined
      );
    },
  },
  {
    name: "get_products_by_category",
    description: "Obtiene productos filtrados por categoría",
    category: "products",
    parameters: [
      { name: "category_id", type: "number", required: true, description: "ID de la categoría" },
      { name: "page", type: "number", required: false, description: "Número de página" },
      { name: "limit", type: "number", required: false, description: "Productos por página" },
    ],
    handler: async (params) => {
      return ProductService.getProductsByCategory(
        params.category_id as number,
        (params.page as number) || 1,
        (params.limit as number) || 10
      );
    },
  },
  {
    name: "get_products_by_line",
    description: "Obtiene productos filtrados por línea (rango de edad)",
    category: "products",
    parameters: [
      { name: "line_id", type: "number", required: true, description: "ID de la línea" },
      { name: "page", type: "number", required: false, description: "Número de página" },
      { name: "limit", type: "number", required: false, description: "Productos por página" },
    ],
    handler: async (params) => {
      return ProductService.getProductsByLine(
        params.line_id as number,
        (params.page as number) || 1,
        (params.limit as number) || 10
      );
    },
  },
  {
    name: "get_products_by_season",
    description: "Obtiene productos filtrados por temporada",
    category: "products",
    parameters: [
      { name: "season_id", type: "number", required: true, description: "ID de la temporada" },
      { name: "page", type: "number", required: false, description: "Número de página" },
      { name: "limit", type: "number", required: false, description: "Productos por página" },
    ],
    handler: async (params) => {
      return ProductService.getProductsBySeason(
        params.season_id as number,
        (params.page as number) || 1,
        (params.limit as number) || 10
      );
    },
  },
  {
    name: "get_products_on_sale",
    description: "Obtiene productos en oferta",
    category: "products",
    parameters: [
      { name: "page", type: "number", required: false, description: "Número de página" },
      { name: "limit", type: "number", required: false, description: "Productos por página" },
    ],
    handler: async (params) => {
      return ProductService.getProductsOnSale(
        (params.page as number) || 1,
        (params.limit as number) || 10
      );
    },
  },
  {
    name: "get_new_arrivals",
    description: "Obtiene los productos más nuevos",
    category: "products",
    parameters: [
      { name: "page", type: "number", required: false, description: "Número de página" },
      { name: "limit", type: "number", required: false, description: "Productos por página" },
    ],
    handler: async (params) => {
      return ProductService.getNewArrivals(
        (params.page as number) || 1,
        (params.limit as number) || 10
      );
    },
  },

  // ==========================================
  // CATALOG TOOLS
  // ==========================================
  {
    name: "get_categories",
    description: "Obtiene todas las categorías de productos",
    category: "catalog",
    parameters: [
      { name: "active_only", type: "boolean", required: false, description: "Solo categorías activas" },
    ],
    handler: async (params) => {
      return CatalogService.getCategories(params.active_only as boolean ?? true);
    },
  },
  {
    name: "get_lines",
    description: "Obtiene todas las líneas (rangos de edad)",
    category: "catalog",
    parameters: [
      { name: "active_only", type: "boolean", required: false, description: "Solo líneas activas" },
    ],
    handler: async (params) => {
      return CatalogService.getLines(params.active_only as boolean ?? true);
    },
  },
  {
    name: "get_product_options",
    description: "Obtiene colores y talles disponibles para un producto",
    category: "catalog",
    parameters: [
      { name: "product_id", type: "number", required: true, description: "ID del producto" },
    ],
    handler: async (params) => {
      return CatalogService.getProductColorsAndSizes(params.product_id as number);
    },
  },
  {
    name: "get_seasons",
    description: "Obtiene todas las temporadas",
    category: "catalog",
    parameters: [
      { name: "active_only", type: "boolean", required: false, description: "Solo temporadas activas" },
    ],
    handler: async (params) => {
      return CatalogService.getSeasons(params.active_only as boolean ?? true);
    },
  },
  {
    name: "get_size_chart",
    description: "Obtiene la guía de talles para una línea específica",
    category: "catalog",
    parameters: [
      { name: "line_id", type: "number", required: true, description: "ID de la línea" },
    ],
    handler: async (params) => {
      return CatalogService.getSizeChartByLine(params.line_id as number);
    },
  },

  // ==========================================
  // ORDER TOOLS
  // ==========================================
  {
    name: "create_order",
    description: "Crea un nuevo pedido",
    category: "orders",
    parameters: [
      { name: "customer_id", type: "number", required: false, description: "ID del cliente" },
      { name: "user_id", type: "number", required: false, description: "ID del usuario" },
      { name: "items", type: "array", required: true, description: "Items del pedido [{product_id, color_id, size_id, quantity}]" },
      { name: "delivery_type", type: "string", required: true, description: "Tipo de entrega: Retiro o Envío" },
      { name: "notes", type: "string", required: false, description: "Notas adicionales" },
    ],
    handler: async (params) => {
      const items = params.items as Array<{
        product_id: number;
        color_id: number;
        size_id: number;
        quantity: number;
      }>;
      return OrderService.createOrder({
        customerId: params.customer_id as number | undefined,
        userId: params.user_id as number | undefined,
        items: items.map((i) => ({
          product_id: i.product_id,
          color_id: i.color_id,
          size_id: i.size_id,
          quantity: i.quantity,
        })),
        deliveryType: params.delivery_type as "Retiro" | "Envío",
        notes: params.notes as string | undefined,
        orderType: "WhatsApp",
      });
    },
  },
  {
    name: "check_order_status",
    description: "Verifica el estado de un pedido",
    category: "orders",
    parameters: [
      { name: "order_id", type: "number", required: false, description: "ID del pedido" },
      { name: "order_uuid", type: "string", required: false, description: "UUID del pedido" },
      { name: "customer_phone", type: "string", required: false, description: "Teléfono del cliente" },
    ],
    handler: async (params) => {
      if (params.order_id || params.order_uuid) {
        const order = await OrderService.getOrderStatus(
          params.order_id as number | undefined,
          params.order_uuid as string | undefined
        );
        return order ? [OrderService.formatOrderStatus(order)] : [];
      } else if (params.customer_phone) {
        const orders = await OrderService.getOrdersByPhone(params.customer_phone as string);
        return orders.map((o) => OrderService.formatOrderStatus(o));
      }
      throw new Error("Debe proporcionar order_id, order_uuid o customer_phone");
    },
  },
  {
    name: "cancel_order",
    description: "Cancela un pedido existente",
    category: "orders",
    parameters: [
      { name: "order_id", type: "number", required: true, description: "ID del pedido a cancelar" },
      { name: "reason", type: "string", required: false, description: "Motivo de la cancelación" },
    ],
    handler: async (params) => {
      return OrderService.cancelOrder(
        params.order_id as number,
        params.reason as string | undefined
      );
    },
  },
  {
    name: "get_order_history",
    description: "Obtiene el historial de pedidos de un cliente",
    category: "orders",
    parameters: [
      { name: "customer_id", type: "number", required: true, description: "ID del cliente" },
      { name: "page", type: "number", required: false, description: "Número de página" },
      { name: "limit", type: "number", required: false, description: "Pedidos por página" },
    ],
    handler: async (params) => {
      const orders = await OrderService.getCustomerOrderHistory(
        params.customer_id as number,
        (params.page as number) || 1,
        (params.limit as number) || 10
      );
      return orders.map((o) => OrderService.formatOrderStatus(o));
    },
  },

  // ==========================================
  // CART TOOLS
  // ==========================================
  {
    name: "get_customer_cart",
    description: "Obtiene el carrito de un cliente",
    category: "cart",
    parameters: [
      { name: "user_id", type: "number", required: true, description: "ID del usuario" },
    ],
    handler: async (params) => {
      return CartService.getCartByUser(params.user_id as number);
    },
  },
  {
    name: "add_to_cart",
    description: "Agrega un producto al carrito",
    category: "cart",
    parameters: [
      { name: "user_id", type: "number", required: true, description: "ID del usuario" },
      { name: "product_id", type: "number", required: true, description: "ID del producto" },
      { name: "color_id", type: "number", required: true, description: "ID del color" },
      { name: "size_id", type: "number", required: true, description: "ID del talle" },
      { name: "quantity", type: "number", required: true, description: "Cantidad" },
    ],
    handler: async (params) => {
      let cart = await CartService.getCartByUser(params.user_id as number);
      let cartId: string;

      if (!cart) {
        const newCart = await CartService.createCart(params.user_id as number);
        cartId = newCart.id;
      } else {
        cartId = cart.id;
      }

      return CartService.addItem(
        cartId,
        params.product_id as number,
        params.color_id as number,
        params.size_id as number,
        params.quantity as number
      );
    },
  },
  {
    name: "update_cart_item",
    description: "Actualiza la cantidad de un item en el carrito",
    category: "cart",
    parameters: [
      { name: "item_id", type: "number", required: true, description: "ID del item" },
      { name: "quantity", type: "number", required: true, description: "Nueva cantidad (0 para eliminar)" },
    ],
    handler: async (params) => {
      if ((params.quantity as number) === 0) {
        return CartService.removeItem(params.item_id as number);
      }
      return CartService.updateItemQuantity(params.item_id as number, params.quantity as number);
    },
  },
  {
    name: "clear_cart",
    description: "Vacía el carrito de un cliente",
    category: "cart",
    parameters: [
      { name: "cart_id", type: "number", required: true, description: "ID del carrito" },
    ],
    handler: async (params) => {
      return CartService.clearCart(params.cart_id as number);
    },
  },

  // ==========================================
  // BUSINESS TOOLS
  // ==========================================
  {
    name: "get_prices_config",
    description: "Obtiene la configuración de precios (envío, descuentos, recargos)",
    category: "business",
    parameters: [],
    handler: async () => {
      return BusinessService.getPricesInfo();
    },
  },
  {
    name: "get_bank_accounts",
    description: "Obtiene las cuentas bancarias para transferencias",
    category: "business",
    parameters: [
      { name: "active_only", type: "boolean", required: false, description: "Solo cuentas activas" },
    ],
    handler: async (params) => {
      return BusinessService.getBankAccounts(params.active_only as boolean ?? true);
    },
  },
  {
    name: "get_physical_places",
    description: "Obtiene los locales físicos y puntos de retiro",
    category: "business",
    parameters: [],
    handler: async () => {
      return BusinessService.getPhysicalPlaces();
    },
  },
  {
    name: "check_shop_status",
    description: "Verifica si la tienda está abierta o cerrada",
    category: "business",
    parameters: [],
    handler: async () => {
      return BusinessService.getShopState();
    },
  },
  {
    name: "get_social_networks",
    description: "Obtiene los links a redes sociales",
    category: "business",
    parameters: [],
    handler: async () => {
      return BusinessService.getSocialNetworks();
    },
  },

  // ==========================================
  // FAQ TOOLS
  // ==========================================
  {
    name: "get_faqs",
    description: "Obtiene todas las preguntas frecuentes",
    category: "faqs",
    parameters: [],
    handler: async () => {
      return FaqService.getAllFaqs();
    },
  },
  {
    name: "search_faq",
    description: "Busca en las preguntas frecuentes",
    category: "faqs",
    parameters: [
      { name: "query", type: "string", required: true, description: "Término de búsqueda" },
    ],
    handler: async (params) => {
      return FaqService.searchFaq(params.query as string);
    },
  },

  // ==========================================
  // WHATSAPP TOOLS
  // ==========================================
  {
    name: "send_product_image",
    description: "Envía la imagen de un producto por WhatsApp",
    category: "whatsapp",
    parameters: [
      { name: "phone", type: "string", required: true, description: "Número de WhatsApp" },
      { name: "product_id", type: "number", required: true, description: "ID del producto" },
    ],
    handler: async (params) => {
      return WhatsAppService.sendProduct(params.phone as string, params.product_id as number);
    },
  },
  {
    name: "send_multiple_product_images",
    description: "Envía las imágenes de múltiples productos por WhatsApp",
    category: "whatsapp",
    parameters: [
      { name: "phone", type: "string", required: true, description: "Número de WhatsApp" },
      { name: "product_ids", type: "array", required: true, description: "Array de IDs de productos" },
    ],
    handler: async (params) => {
      return WhatsAppService.sendProducts(params.phone as string, params.product_ids as number[]);
    },
  },
  {
    name: "send_order_images",
    description: "Envía las imágenes de los productos de un pedido por WhatsApp",
    category: "whatsapp",
    parameters: [
      { name: "phone", type: "string", required: true, description: "Número de WhatsApp" },
      { name: "order_id", type: "number", required: true, description: "ID del pedido" },
    ],
    handler: async (params) => {
      return WhatsAppService.sendOrderDetails(params.phone as string, params.order_id as number);
    },
  },
];

// ============================================
// ROUTES
// ============================================

/**
 * Health Check
 * GET /api/health
 */
app.get("/api/health", (_req: Request, res: Response) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    service: "littlemanny-mcp-http",
    version: "1.0.0",
  });
});

/**
 * List all available tools
 * GET /api/tools
 */
app.get("/api/tools", (_req: Request, res: Response) => {
  const toolList = tools.map((t) => ({
    name: t.name,
    description: t.description,
    category: t.category,
    parameters: t.parameters,
  }));

  // Group by category
  const byCategory = toolList.reduce((acc, tool) => {
    if (!acc[tool.category]) acc[tool.category] = [];
    acc[tool.category].push(tool);
    return acc;
  }, {} as Record<string, typeof toolList>);

  res.json({
    total: tools.length,
    categories: Object.keys(byCategory),
    tools: toolList,
    by_category: byCategory,
  });
});

/**
 * Get tool details
 * GET /api/tools/:toolName
 */
app.get("/api/tools/:toolName", (req: Request, res: Response) => {
  const { toolName } = req.params;
  const tool = tools.find((t) => t.name === toolName);

  if (!tool) {
    res.status(404).json({
      success: false,
      error: `Tool '${toolName}' not found`,
      available_tools: tools.map((t) => t.name),
    });
    return;
  }

  res.json({
    name: tool.name,
    description: tool.description,
    category: tool.category,
    parameters: tool.parameters,
  });
});

/**
 * Execute a tool
 * POST /api/tools/:toolName
 * Body: { ...parameters }
 */
app.post("/api/tools/:toolName", async (req: Request, res: Response) => {
  const { toolName } = req.params;
  const params = req.body;

  const tool = tools.find((t) => t.name === toolName);

  if (!tool) {
    res.status(404).json({
      success: false,
      error: `Tool '${toolName}' not found`,
      available_tools: tools.map((t) => t.name),
    });
    return;
  }

  // Validate required parameters
  const missingParams = tool.parameters
    .filter((p) => p.required && params[p.name] === undefined)
    .map((p) => p.name);

  if (missingParams.length > 0) {
    res.status(400).json({
      success: false,
      error: "Missing required parameters",
      missing: missingParams,
      required_parameters: tool.parameters.filter((p) => p.required),
    });
    return;
  }

  try {
    console.log(`[TOOL] Executing: ${toolName}`, params);
    const result = await tool.handler(params);
    
    res.json({
      success: true,
      tool: toolName,
      result,
    });
  } catch (error) {
    console.error(`[ERROR] Tool ${toolName}:`, error);
    res.status(500).json({
      success: false,
      tool: toolName,
      error: (error as Error).message,
    });
  }
});

/**
 * Execute multiple tools in sequence
 * POST /api/tools/batch
 * Body: { calls: [{ tool: "tool_name", params: {...} }, ...] }
 */
app.post("/api/batch", async (req: Request, res: Response) => {
  const { calls } = req.body as { calls: Array<{ tool: string; params: Record<string, unknown> }> };

  if (!calls || !Array.isArray(calls)) {
    res.status(400).json({
      success: false,
      error: "Body must contain 'calls' array",
    });
    return;
  }

  const results = [];

  for (const call of calls) {
    const tool = tools.find((t) => t.name === call.tool);

    if (!tool) {
      results.push({
        tool: call.tool,
        success: false,
        error: `Tool '${call.tool}' not found`,
      });
      continue;
    }

    try {
      const result = await tool.handler(call.params || {});
      results.push({
        tool: call.tool,
        success: true,
        result,
      });
    } catch (error) {
      results.push({
        tool: call.tool,
        success: false,
        error: (error as Error).message,
      });
    }
  }

  res.json({
    success: true,
    total: calls.length,
    successful: results.filter((r) => r.success).length,
    failed: results.filter((r) => !r.success).length,
    results,
  });
});

/**
 * Get OpenAI-compatible function definitions
 * GET /api/openai/functions
 * Returns tools in OpenAI function calling format
 */
app.get("/api/openai/functions", (_req: Request, res: Response) => {
  const functions = tools.map((t) => ({
    name: t.name,
    description: t.description,
    parameters: {
      type: "object",
      properties: t.parameters.reduce((acc, p) => {
        acc[p.name] = {
          type: p.type === "array" ? "array" : p.type,
          description: p.description,
        };
        return acc;
      }, {} as Record<string, unknown>),
      required: t.parameters.filter((p) => p.required).map((p) => p.name),
    },
  }));

  res.json({ functions });
});

// ============================================
// ERROR HANDLING
// ============================================

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error("[ERROR]", err);
  res.status(500).json({
    success: false,
    error: err.message,
  });
});

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: "Endpoint not found",
    available_endpoints: [
      "GET  /api/health",
      "GET  /api/tools",
      "GET  /api/tools/:toolName",
      "POST /api/tools/:toolName",
      "POST /api/batch",
      "GET  /api/openai/functions",
    ],
  });
});

// ============================================
// START SERVER
// ============================================

app.listen(PORT, () => {
  console.log("═══════════════════════════════════════════════════════");
  console.log("  🚀 Little Manny MCP HTTP Server");
  console.log("═══════════════════════════════════════════════════════");
  console.log(`  📡 Server running on: http://localhost:${PORT}`);
  console.log(`  🔧 Tools available: ${tools.length}`);
  console.log("");
  console.log("  Endpoints:");
  console.log(`  • GET  http://localhost:${PORT}/api/health`);
  console.log(`  • GET  http://localhost:${PORT}/api/tools`);
  console.log(`  • POST http://localhost:${PORT}/api/tools/:toolName`);
  console.log(`  • POST http://localhost:${PORT}/api/batch`);
  console.log(`  • GET  http://localhost:${PORT}/api/openai/functions`);
  console.log("═══════════════════════════════════════════════════════");
});

export default app;
