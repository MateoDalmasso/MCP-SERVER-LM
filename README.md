# Little Manny - MCP Server for WhatsApp

MCP (Model Context Protocol) server to integrate a WhatsApp bot with the Little Manny system.

## Customer Identification Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                     IDENTIFICATION FLOW                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  1. Customer writes via WhatsApp                                │
│              ↓                                                   │
│  2. Use "identify_whatsapp_customer" with the phone number      │
│              ↓                                                   │
│     Found by phone?                                             │
│         ├── YES → Customer identified ✓ → Handle request        │
│         └── NO → Ask customer for DNI/CUIT                      │
│                          ↓                                       │
│  3. Search again with the document                              │
│              ↓                                                   │
│     Found by document?                                          │
│         ├── YES → Customer identified ✓ → Handle request        │
│         └── NO → Offer to register as new customer              │
│                          ↓                                       │
│  4. Use "create_customer" to register                           │
│              ↓                                                   │
│     Customer registered ✓ → Can now place orders                │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

## Features

### 🔐 Identification (Main Tool)

- **identify_whatsapp_customer**: Identifies customer first by phone, then by DNI/CUIT

### 🛒 Order Management

- **search_products**: Search products by name, code or category
- **check_stock**: Check stock availability by product/color/size
- **create_order**: Create a new complete order
- **check_order_status**: Check the status of an existing order

### 👥 Customer Management

- **find_customer**: Search customers by phone, email or CUIT
- **create_customer**: Register a new wholesale customer

### ❓ Frequently Asked Questions

- **get_faqs**: Get all FAQs from the system
- **search_faq**: Search for relevant answers by keywords

## Installation

```bash
cd mcp
npm install
```

## Configuration

1. Copy the environment variables example file:

```bash
cp .env.example .env
```

2. Edit `.env` with Strapi connection data:

```env
# Strapi server URL (with GraphQL endpoint)
STRAPI_URL=http://localhost:1337/graphql

# Strapi API Token (create from Admin > Settings > API Tokens)
STRAPI_TOKEN=your_api_token
```

### Creating an API Token in Strapi

1. Go to Strapi admin panel
2. Settings > API Tokens
3. Create new token with permissions:
   - `customer`: find, findOne, create
   - `product`: find, findOne
   - `quantity-product`: find
   - `order`: find, findOne, create
   - `detail-order`: create
   - `faq`: find
   - `color`: find
   - `size`: find

## Usage

### Build (TypeScript to JavaScript)

```bash
npm run build
```

### Run the server

```bash
npm start
```

### Development mode (with hot reload)

```bash
npm run dev
```

## Claude Desktop Configuration

Add this configuration to your `claude_desktop_config.json` file:

```json
{
  "mcpServers": {
    "littlemanny": {
      "command": "node",
      "args": ["C:/Users/Cbardy/Proyectos/LM/back-end/mcp/dist/index.js"],
      "env": {
        "STRAPI_URL": "http://localhost:1337/graphql",
        "STRAPI_TOKEN": "your_api_token_here"
      }
    }
  }
}
```

> **Note**: The server now uses TypeScript. Make sure to run `npm run build` first and point to the `dist/index.js` file.

## WhatsApp Usage Flow

### 1. Identify the customer (ALWAYS FIRST)

```
User writes: "Hello, I want to place an order"

Bot:
1. Uses `identify_whatsapp_customer` with the message phone number
   - If registered → Greets by name and assists
   - If NOT registered → Asks for DNI/CUIT
2. Uses `identify_whatsapp_customer` again with the document
   - If registered → Greets and assists
   - If NOT found → Uses `create_customer` to register them
```

### 2. New customer wants to place an order

```
User: "I want to see t-shirts"

Bot:
1. Customer already identified from previous step
2. Uses `search_products` to show options
3. Uses `check_stock` to verify availability
4. Uses `create_order` to register the order
```

### 3. Customer checks order status

```
User: "How is my order?"

Bot:
1. Customer already identified
2. Uses `check_order_status` with customer_phone
3. Responds with current status
```

### 4. Customer has a question

```
User: "Do you ship to other provinces?"

Bot:
1. Uses `search_faq` with keywords
2. Responds with information from relevant FAQs
```

## Data Structures

### Customer

```json
{
  "id": 1,
  "name": "Juan Pérez",
  "business_name": "Comercio ABC",
  "cuit": "20123456789",
  "phone": "1155667788",
  "email": "juan@comercioabc.com",
  "province": "Buenos Aires",
  "city": "CABA",
  "address": "Av. Corrientes 1234",
  "transport": "OCA",
  "bill_type": "A",
  "fiscal_condition": "Responsable inscripto"
}
```

### Product

```json
{
  "id": 1,
  "code": "12345",
  "title": "Boys Printed T-Shirt",
  "price": 5000,
  "discount": 10,
  "discount_type": "percentage",
  "available": true,
  "sizes": ["2", "4", "6", "8"],
  "colors": ["White", "Black", "Red"]
}
```

### Order

```json
{
  "id": 100,
  "uuid": "abc-123-def",
  "date": "2024-01-15",
  "price": 25000,
  "paid": 10000,
  "balance": 15000,
  "delivery_type": "Shipping",
  "status": {
    "prepared": true,
    "assembly": false,
    "controlled": false,
    "finalized": false
  },
  "tracking": "OCA-12345678",
  "items": [...]
}
```

## Type System

The MCP server includes comprehensive TypeScript types aligned with the frontend:

### Customer Types

- `CustomerBillType`: "A" | "B" (invoice types)
- `CustomerCondition`: Fiscal conditions (IVA categories)
- `CustomerWhereToPickUp`: Pickup location options
- `CustomerValueToDeclare`: Declaration value options

### Product Types

- `ProductDiscountType`: "porcentaje" | "precio" (percentage or fixed price)
- `ProductLine`: Product line keys (remeras, buzos, camperas, etc.)

### Order Types

- `OrderType`: Order origin (Showroom, WhatsApp, Instagram, TikTok, MercadoLibre, Tienda)
- `DeliveryType`: "Retiro" | "Envío" (pickup or shipping)
- `OrderPayType`: Payment methods (Efectivo, Transferencia, Cheque, MercadoPago, Otro)

## Considerations

- Prices are automatically calculated considering active discounts
- Stock is updated in real-time when creating an order
- Orders are created with type_order = "WhatsApp"
- New customers are created without system access user (contact data only)
- **Requires Node.js 18+** for TypeScript and modern ECMAScript features

## Project Structure

```
mcp/
├── src/
│   ├── index.ts           # Main server entry point
│   ├── types/
│   │   └── index.ts       # TypeScript type definitions
│   ├── graphql/
│   │   ├── client.ts      # GraphQL client configuration
│   │   └── queries/
│   │       ├── customers.ts
│   │       ├── products.ts
│   │       ├── orders.ts
│   │       └── faqs.ts
│   └── services/
│       ├── customer.service.ts
│       ├── product.service.ts
│       ├── order.service.ts
│       └── faq.service.ts
├── dist/                   # Compiled JavaScript output
├── package.json
├── tsconfig.json
└── .env.example
```
