# Little Manny - MCP Server para WhatsApp

Servidor MCP (Model Context Protocol) para integrar un bot de WhatsApp con el sistema de Little Manny.

## Flujo de Identificación de Cliente

```
┌─────────────────────────────────────────────────────────────────┐
│                     FLUJO DE IDENTIFICACIÓN                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  1. Cliente escribe por WhatsApp                                │
│              ↓                                                   │
│  2. Usar "identificar_cliente_whatsapp" con el teléfono         │
│              ↓                                                   │
│     ¿Encontrado por teléfono?                                   │
│         ├── SÍ → Cliente identificado ✓ → Atender consulta      │
│         └── NO → Pedir DNI/CUIT al cliente                      │
│                          ↓                                       │
│  3. Buscar nuevamente con el documento                          │
│              ↓                                                   │
│     ¿Encontrado por documento?                                  │
│         ├── SÍ → Cliente identificado ✓ → Atender consulta      │
│         └── NO → Ofrecer registrarlo como nuevo cliente         │
│                          ↓                                       │
│  4. Usar "crear_cliente" para registrarlo                       │
│              ↓                                                   │
│     Cliente registrado ✓ → Ya puede hacer pedidos               │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

## Funcionalidades

### 🔐 Identificación (Herramienta Principal)

- **identificar_cliente_whatsapp**: Identifica al cliente primero por teléfono, luego por DNI/CUIT

### 🛒 Gestión de Pedidos

- **buscar_productos**: Busca productos por nombre, código o categoría
- **consultar_stock**: Consulta disponibilidad de stock por producto/color/talle
- **crear_pedido**: Crea un nuevo pedido completo
- **consultar_estado_pedido**: Consulta el estado de un pedido existente

### 👥 Gestión de Clientes

- **buscar_cliente**: Busca clientes por teléfono, email o CUIT
- **crear_cliente**: Da de alta un nuevo cliente mayorista

### ❓ Preguntas Frecuentes

- **obtener_faqs**: Obtiene todas las FAQs del sistema
- **buscar_faq**: Busca respuestas relevantes por palabras clave

## Instalación

```bash
cd mcp
npm install
```

## Configuración

1. Copia el archivo de ejemplo de variables de entorno:

```bash
cp .env.example .env
```

2. Edita `.env` con los datos de conexión a Strapi:

```env
# URL del servidor Strapi (con el endpoint de GraphQL)
STRAPI_URL=http://localhost:1337/graphql

# Token de API de Strapi (crear desde Admin > Settings > API Tokens)
STRAPI_TOKEN=tu_token_de_api
```

### Crear un API Token en Strapi

1. Ve al panel de administración de Strapi
2. Configuración > API Tokens
3. Crear nuevo token con permisos:
   - `customer`: find, findOne, create
   - `product`: find, findOne
   - `quantity-product`: find
   - `order`: find, findOne, create
   - `detail-order`: create
   - `faq`: find
   - `color`: find
   - `size`: find

## Uso

### Ejecutar el servidor

```bash
npm start
```

### Modo desarrollo (con hot reload)

```bash
npm run dev
```

## Configuración en Claude Desktop

Agrega esta configuración en tu archivo `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "littlemanny": {
      "command": "node",
      "args": ["C:/Users/Cbardy/Proyectos/LM/back-end/mcp/src/index.js"],
      "env": {
        "STRAPI_URL": "http://localhost:1337/graphql",
        "STRAPI_TOKEN": "tu_token_de_api_aqui"
      }
    }
  }
}
```

## Flujo de Uso para WhatsApp

### 1. Identificar al cliente (SIEMPRE PRIMERO)

```
Usuario escribe: "Hola, quiero hacer un pedido"

Bot:
1. Usa `identificar_cliente_whatsapp` con el teléfono del mensaje
   - Si está registrado → Lo saluda por nombre y atiende
   - Si NO está registrado → Le pide DNI/CUIT
2. Vuelve a usar `identificar_cliente_whatsapp` con el documento
   - Si está registrado → Lo saluda y atiende
   - Si NO está → Usa `crear_cliente` para registrarlo
```

### 2. Cliente nuevo quiere hacer un pedido

```
Usuario: "Quiero ver remeras"

Bot:
1. Ya tiene al cliente identificado del paso anterior
2. Usa `buscar_productos` para mostrar opciones
3. Usa `consultar_stock` para verificar disponibilidad
4. Usa `crear_pedido` para registrar el pedido
```

### 3. Cliente consulta estado de pedido

```
Usuario: "¿Cómo va mi pedido?"

Bot:
1. Ya tiene al cliente identificado
2. Usa `consultar_estado_pedido` con el telefono_cliente
3. Responde con el estado actual
```

### 4. Cliente tiene una pregunta

```
Usuario: "¿Hacen envíos al interior?"

Bot:
1. Usa `buscar_faq` con las palabras clave
2. Responde con la información de las FAQs relevantes
```

## Estructura de Datos

### Cliente (Customer)

```json
{
  "id": 1,
  "nombre": "Juan Pérez",
  "razon_social": "Comercio ABC",
  "cuit": "20123456789",
  "telefono": "1155667788",
  "email": "juan@comercioabc.com",
  "provincia": "Buenos Aires",
  "localidad": "CABA",
  "direccion": "Av. Corrientes 1234",
  "transporte": "OCA",
  "tipo_factura": "A",
  "condicion_fiscal": "Responsable inscripto"
}
```

### Producto

```json
{
  "id": 1,
  "codigo": "12345",
  "nombre": "Remera Niño Estampada",
  "precio": 5000,
  "descuento": 10,
  "tipo_descuento": "porcentaje",
  "disponible": true,
  "talles": ["2", "4", "6", "8"],
  "colores": ["Blanco", "Negro", "Rojo"]
}
```

### Pedido

```json
{
  "id": 100,
  "uuid": "abc-123-def",
  "fecha": "2024-01-15",
  "precio": 25000,
  "pagado": 10000,
  "saldo": 15000,
  "tipo_entrega": "Envío",
  "estados": {
    "preparado": true,
    "armado": false,
    "controlado": false,
    "finalizado": false
  },
  "tracking": "OCA-12345678",
  "items": [...]
}
```

## Consideraciones

- Los precios se calculan automáticamente considerando descuentos vigentes
- El stock se actualiza en tiempo real al crear un pedido
- Los pedidos se crean con type_order = "WhatsApp"
- Los clientes nuevos se crean sin usuario de acceso al sistema (solo datos de contacto)
