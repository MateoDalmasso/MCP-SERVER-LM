#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { CustomerService } from "./services/customer.service.js";
import { FaqService } from "./services/faq.service.js";
import { OrderService } from "./services/order.service.js";
import { ProductService } from "./services/product.service.js";

// Crear servidor MCP
const server = new McpServer({
  name: "littlemanny-whatsapp",
  version: "1.0.0",
  description:
    "Servidor MCP para gestión de pedidos via WhatsApp - Little Manny",
});

// ============================================
// HERRAMIENTA PRINCIPAL: IDENTIFICACIÓN DE CLIENTE
// ============================================

server.tool(
  "identificar_cliente_whatsapp",
  `Identifica a un cliente que escribe por WhatsApp. 
  FLUJO:
  1. Primero busca por el número de teléfono de WhatsApp
  2. Si no lo encuentra, pide al cliente su DNI o CUIT para buscarlo
  3. Si no existe, devuelve que no está registrado para proceder a crearlo
  
  Usar esta herramienta al inicio de cada conversación para saber con quién se está hablando.`,
  {
    telefono: z
      .string()
      .describe("Número de teléfono de WhatsApp del cliente (sin el +549)"),
    documento: z
      .string()
      .optional()
      .describe(
        "DNI o CUIT del cliente (solo si el teléfono no lo identificó)"
      ),
  },
  async ({ telefono, documento }) => {
    try {
      const resultado = await CustomerService.identificarCliente({
        telefono,
        documento,
      });

      if (resultado.encontrado) {
        const c = resultado.cliente;
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  identificado: true,
                  metodo_identificacion: resultado.metodo,
                  cliente: {
                    id: c.id,
                    nombre: c.name || c.business_name,
                    razon_social: c.business_name,
                    cuit: c.cuit,
                    telefono: c.phone,
                    email: c.email,
                    provincia: c.province,
                    localidad: c.location,
                    direccion: c.address,
                    transporte: c.transport,
                    tipo_factura: c.bill_type,
                    condicion_fiscal: c.condition,
                  },
                  mensaje_sugerido: `¡Hola ${
                    c.name || c.business_name
                  }! ¿En qué puedo ayudarte hoy?`,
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
                  identificado: false,
                  telefono_buscado: telefono,
                  documento_buscado: documento || null,
                  mensaje_sugerido: documento
                    ? "No encontré tu registro. Para poder atenderte, necesito que te registres como cliente. ¿Querés que te ayude con el registro?"
                    : "No encontré tu número registrado. ¿Podrías indicarme tu DNI o CUIT para buscarte?",
                  accion_siguiente: documento
                    ? "crear_cliente"
                    : "pedir_documento",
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
            text: JSON.stringify({ error: error.message }),
          },
        ],
        isError: true,
      };
    }
  }
);

// ============================================
// HERRAMIENTAS PARA GESTIÓN DE CLIENTES
// ============================================

server.tool(
  "buscar_cliente",
  "Busca un cliente por número de teléfono, email o CUIT.",
  {
    telefono: z.string().optional().describe("Número de teléfono del cliente"),
    email: z.string().optional().describe("Email del cliente"),
    cuit: z.string().optional().describe("CUIT del cliente"),
  },
  async ({ telefono, email, cuit }) => {
    try {
      const customer = await CustomerService.findCustomer({
        telefono,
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
                  encontrado: true,
                  cliente: {
                    id: customer.id,
                    nombre: customer.name,
                    razon_social: customer.business_name,
                    cuit: customer.cuit,
                    telefono: customer.phone,
                    email: customer.email,
                    provincia: customer.province,
                    localidad: customer.location,
                    direccion: customer.address,
                    transporte: customer.transport,
                    tipo_factura: customer.bill_type,
                    condicion_fiscal: customer.condition,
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
                encontrado: false,
                mensaje:
                  "No se encontró ningún cliente con los datos proporcionados",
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
            text: JSON.stringify({ error: error.message }),
          },
        ],
        isError: true,
      };
    }
  }
);

server.tool(
  "crear_cliente",
  `Crea un nuevo cliente mayorista en el sistema. 
  Usar cuando el cliente no está registrado y quiere hacer un pedido.
  Campos requeridos: razon_social, cuit, telefono, email, provincia, localidad, tipo_factura, condicion_fiscal`,
  {
    nombre: z.string().optional().describe("Nombre del contacto"),
    razon_social: z.string().describe("Razón social del negocio (requerido)"),
    cuit: z.string().describe("CUIT del cliente (requerido)"),
    telefono: z.string().describe("Número de teléfono (requerido)"),
    email: z.string().describe("Email del cliente (requerido)"),
    provincia: z.string().describe("Provincia (requerido)"),
    localidad: z.string().describe("Localidad (requerido)"),
    direccion: z.string().optional().describe("Dirección completa"),
    transporte: z
      .string()
      .optional()
      .describe("Transporte preferido para envíos"),
    tipo_factura: z
      .enum(["A", "B"])
      .describe("Tipo de factura: A o B (requerido)"),
    condicion_fiscal: z
      .enum(["Responsable inscripto", "Monotributista", "Consumidor final"])
      .describe("Condición fiscal (requerido)"),
  },
  async (params) => {
    try {
      const customer = await CustomerService.createCustomer({
        name: params.nombre || "",
        business_name: params.razon_social,
        cuit: params.cuit,
        phone: params.telefono,
        email: params.email,
        province: params.provincia,
        location: params.localidad,
        address: params.direccion || "",
        transport: params.transporte || "",
        bill_type: params.tipo_factura,
        condition: params.condicion_fiscal,
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                exito: true,
                mensaje:
                  "¡Cliente creado exitosamente! Ya podés hacer pedidos.",
                cliente: {
                  id: customer.id,
                  razon_social: customer.business_name,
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
            text: JSON.stringify({ error: error.message }),
          },
        ],
        isError: true,
      };
    }
  }
);

// ============================================
// HERRAMIENTAS PARA PRODUCTOS Y PEDIDOS
// ============================================

server.tool(
  "buscar_productos",
  "Busca productos disponibles por nombre, código o categoría.",
  {
    busqueda: z
      .string()
      .optional()
      .describe("Término de búsqueda (nombre o parte del nombre)"),
    codigo: z.string().optional().describe("Código exacto del producto"),
    categoria: z.string().optional().describe("Nombre de la categoría"),
    limite: z
      .number()
      .optional()
      .default(10)
      .describe("Cantidad máxima de resultados"),
  },
  async ({ busqueda, codigo, categoria, limite }) => {
    try {
      const products = await ProductService.searchProducts({
        busqueda,
        codigo,
        categoria,
        limite,
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                cantidad: products.length,
                productos: products.map((p) => ({
                  id: p.id,
                  codigo: p.code,
                  nombre: p.title,
                  precio: p.price,
                  descuento: p.discount,
                  tipo_descuento: p.discount_type,
                  disponible: !p.sold_out,
                  talles: p.sizes?.map((s) => s.name) || [],
                  colores: p.colors?.map((c) => c.name) || [],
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
            text: JSON.stringify({ error: error.message }),
          },
        ],
        isError: true,
      };
    }
  }
);

server.tool(
  "consultar_stock",
  "Consulta el stock disponible de un producto específico por color y talle.",
  {
    producto_id: z.number().describe("ID del producto"),
    color: z.string().optional().describe("Nombre del color (opcional)"),
    talle: z.string().optional().describe("Talle específico (opcional)"),
  },
  async ({ producto_id, color, talle }) => {
    try {
      const stock = await ProductService.getStock(producto_id, color, talle);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                producto_id,
                stock: stock.map((s) => ({
                  color: s.color_name,
                  talle: s.size_name,
                  cantidad_showroom: s.quantity_showroom,
                  cantidad_deposito: s.quantity_store_1,
                  total: s.quantity_showroom + s.quantity_store_1,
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
            text: JSON.stringify({ error: error.message }),
          },
        ],
        isError: true,
      };
    }
  }
);

server.tool(
  "crear_pedido",
  `Crea un nuevo pedido para un cliente. 
  Requiere que el cliente esté identificado previamente.
  Los items deben incluir producto_id, color_id, talle_id y cantidad.`,
  {
    cliente_id: z
      .number()
      .optional()
      .describe("ID del cliente (del registro de customers)"),
    usuario_id: z
      .number()
      .optional()
      .describe("ID del usuario (si tiene cuenta en el sistema)"),
    items: z
      .array(
        z.object({
          producto_id: z.number().describe("ID del producto"),
          color_id: z.number().describe("ID del color"),
          talle_id: z.number().describe("ID del talle"),
          cantidad: z.number().describe("Cantidad de unidades"),
        })
      )
      .describe("Lista de items del pedido"),
    tipo_entrega: z.enum(["Retiro", "Envío"]).describe("Tipo de entrega"),
    notas: z.string().optional().describe("Notas adicionales del cliente"),
  },
  async ({ cliente_id, usuario_id, items, tipo_entrega, notas }) => {
    try {
      const order = await OrderService.createOrder({
        customerId: cliente_id,
        userId: usuario_id,
        items,
        deliveryType: tipo_entrega,
        notes: notas,
        orderType: "WhatsApp",
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                exito: true,
                mensaje: "¡Pedido creado exitosamente!",
                pedido: {
                  id: order.id,
                  uuid: order.uuid,
                  precio_total: order.price,
                  tipo_entrega: order.type_delivery,
                  estado: "Pendiente de preparación",
                },
                mensaje_cliente: `Tu pedido #${order.id} fue creado. Total: $${order.price}. Te avisaremos cuando esté listo.`,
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
            text: JSON.stringify({ error: error.message }),
          },
        ],
        isError: true,
      };
    }
  }
);

server.tool(
  "consultar_estado_pedido",
  `Consulta el estado de pedidos. 
  Puede buscar por ID de pedido, UUID, o por teléfono del cliente para ver sus últimos pedidos.`,
  {
    pedido_id: z.number().optional().describe("ID numérico del pedido"),
    pedido_uuid: z.string().optional().describe("UUID del pedido"),
    telefono_cliente: z
      .string()
      .optional()
      .describe("Teléfono del cliente para ver sus pedidos"),
  },
  async ({ pedido_id, pedido_uuid, telefono_cliente }) => {
    try {
      let orders;

      if (pedido_id || pedido_uuid) {
        const order = await OrderService.getOrderStatus(pedido_id, pedido_uuid);
        orders = [order];
      } else if (telefono_cliente) {
        orders = await OrderService.getOrdersByPhone(telefono_cliente);
      } else {
        throw new Error(
          "Debe proporcionar pedido_id, pedido_uuid o telefono_cliente"
        );
      }

      if (!orders || orders.length === 0) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                encontrado: false,
                mensaje: "No se encontraron pedidos",
              }),
            },
          ],
        };
      }

      const pedidosFormateados = orders.map((o) =>
        OrderService.formatOrderStatus(o)
      );

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                cantidad: pedidosFormateados.length,
                pedidos: pedidosFormateados,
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
            text: JSON.stringify({ error: error.message }),
          },
        ],
        isError: true,
      };
    }
  }
);

// ============================================
// HERRAMIENTAS PARA FAQ
// ============================================

server.tool(
  "obtener_faqs",
  "Obtiene todas las preguntas frecuentes del sistema para responder consultas de clientes.",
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
                cantidad: faqs.length,
                preguntas_frecuentes: faqs.map((f) => ({
                  pregunta: f.title,
                  respuesta: f.content,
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
            text: JSON.stringify({ error: error.message }),
          },
        ],
        isError: true,
      };
    }
  }
);

server.tool(
  "buscar_faq",
  "Busca en las FAQ por palabras clave para encontrar respuestas relevantes a consultas de clientes.",
  {
    consulta: z.string().describe("Palabras clave o pregunta del cliente"),
  },
  async ({ consulta }) => {
    try {
      const faqs = await FaqService.searchFaq(consulta);

      if (faqs.length === 0) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                encontrado: false,
                mensaje:
                  "No encontré información sobre esa consulta en las FAQ",
                sugerencia:
                  "Podés reformular la pregunta o consultar con un asesor",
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
                cantidad: faqs.length,
                resultados: faqs.map((f) => ({
                  pregunta: f.title,
                  respuesta: f.content,
                  relevancia: f.score,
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
            text: JSON.stringify({ error: error.message }),
          },
        ],
        isError: true,
      };
    }
  }
);

// ============================================
// RECURSOS (Información contextual)
// ============================================

server.resource("info_negocio", "littlemanny://info/negocio", async () => ({
  contents: [
    {
      uri: "littlemanny://info/negocio",
      mimeType: "text/plain",
      text: `
Little Manny - Venta Mayorista de Ropa Infantil

INFORMACIÓN GENERAL:
- Somos una tienda mayorista de ropa para niños
- Vendemos exclusivamente a comerciantes/revendedores
- Contamos con showroom físico y venta online

TIPOS DE ENTREGA:
- Retiro en local: El cliente retira en nuestro showroom
- Envío: Despachamos por transporte a todo el país

FORMAS DE PAGO:
- Efectivo
- Transferencia bancaria
- Cheques (con fecha de cobro)

CANALES DE VENTA:
- Showroom físico
- WhatsApp
- Instagram
- TikTok
- Tienda Online

REQUISITOS PARA COMPRAR:
- Ser comerciante/revendedor
- Tener CUIT
- Completar registro de cliente

FLUJO DE ATENCIÓN POR WHATSAPP:
1. Identificar al cliente por su número de teléfono
2. Si no está registrado, pedir DNI/CUIT para buscarlo
3. Si no existe, solicitar datos para registrarlo
4. Una vez identificado, puede consultar productos, hacer pedidos o preguntar por estado de pedidos
      `,
    },
  ],
}));

// ============================================
// INICIAR SERVIDOR
// ============================================

async function main() {
  try {
    console.error("🚀 Iniciando servidor MCP Little Manny...");

    // Iniciar transporte stdio
    const transport = new StdioServerTransport();
    await server.connect(transport);

    console.error("✅ Servidor MCP Little Manny iniciado correctamente");
    console.error("📱 Listo para atender consultas de WhatsApp");
  } catch (error) {
    console.error("❌ Error al iniciar servidor:", error);
    process.exit(1);
  }
}

main();
