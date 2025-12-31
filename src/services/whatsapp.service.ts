import dotenv from "dotenv";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: join(__dirname, "../../.env") });

const STRAPI_URL = process.env.STRAPI_URL || "http://localhost:1337";
const STRAPI_TOKEN = process.env.STRAPI_TOKEN || "";

// ============================================
// TYPES
// ============================================

interface WhatsAppMessageResponse {
  success: boolean;
  messageId?: string;
  phone?: string;
  error?: string;
}

interface SendProductResponse {
  success: boolean;
  message: string;
  data?: WhatsAppMessageResponse;
  error?: string;
}

interface SendProductsResponse {
  success: boolean;
  message: string;
  data?: Array<{
    productId: number;
    success: boolean;
    messageId?: string;
    error?: string;
  }>;
  error?: string;
}

// ============================================
// WHATSAPP SERVICE
// ============================================

export const WhatsAppService = {
  /**
   * Send a single product image via WhatsApp
   * Uses the existing Strapi endpoint
   */
  async sendProduct(
    phoneNumber: string,
    productId: number
  ): Promise<SendProductResponse> {
    const url = `${STRAPI_URL}/api/whatsapp/send-product`;

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(STRAPI_TOKEN && { Authorization: `Bearer ${STRAPI_TOKEN}` }),
        },
        body: JSON.stringify({
          phoneNumber,
          productId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: "Failed to send product",
          error: data.error || response.statusText,
        };
      }

      return data as SendProductResponse;
    } catch (error) {
      return {
        success: false,
        message: "Error connecting to WhatsApp service",
        error: (error as Error).message,
      };
    }
  },

  /**
   * Send multiple product images via WhatsApp
   * Uses the existing Strapi endpoint
   */
  async sendProducts(
    phoneNumber: string,
    productIds: number[]
  ): Promise<SendProductsResponse> {
    const url = `${STRAPI_URL}/api/whatsapp/send-products`;

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(STRAPI_TOKEN && { Authorization: `Bearer ${STRAPI_TOKEN}` }),
        },
        body: JSON.stringify({
          phoneNumber,
          productIds,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: "Failed to send products",
          error: data.error || response.statusText,
        };
      }

      return data as SendProductsResponse;
    } catch (error) {
      return {
        success: false,
        message: "Error connecting to WhatsApp service",
        error: (error as Error).message,
      };
    }
  },

  /**
   * Send order details via WhatsApp
   * Uses the existing Strapi endpoint
   */
  async sendOrderDetails(
    phoneNumber: string,
    orderId: number
  ): Promise<SendProductsResponse> {
    const url = `${STRAPI_URL}/api/whatsapp/send-order`;

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(STRAPI_TOKEN && { Authorization: `Bearer ${STRAPI_TOKEN}` }),
        },
        body: JSON.stringify({
          phoneNumber,
          orderId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: "Failed to send order details",
          error: data.error || response.statusText,
        };
      }

      return data as SendProductsResponse;
    } catch (error) {
      return {
        success: false,
        message: "Error connecting to WhatsApp service",
        error: (error as Error).message,
      };
    }
  },

  /**
   * Send a custom image via WhatsApp
   * Uses the existing Strapi endpoint
   */
  async sendImage(
    phoneNumber: string,
    imageUrl: string,
    caption?: string
  ): Promise<SendProductResponse> {
    const url = `${STRAPI_URL}/api/whatsapp/send-image`;

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(STRAPI_TOKEN && { Authorization: `Bearer ${STRAPI_TOKEN}` }),
        },
        body: JSON.stringify({
          phoneNumber,
          imageUrl,
          caption: caption || "",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          message: "Failed to send image",
          error: data.error || response.statusText,
        };
      }

      return data as SendProductResponse;
    } catch (error) {
      return {
        success: false,
        message: "Error connecting to WhatsApp service",
        error: (error as Error).message,
      };
    }
  },
};
