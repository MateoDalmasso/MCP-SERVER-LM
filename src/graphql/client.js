import dotenv from "dotenv";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Cargar variables de entorno
dotenv.config({ path: join(__dirname, "../../.env") });

const STRAPI_URL = process.env.STRAPI_URL || "http://localhost:1337";
const STRAPI_TOKEN = process.env.STRAPI_TOKEN || "";

/**
 * Cliente GraphQL para Strapi
 */
export const graphqlClient = {
  /**
   * Ejecuta una query GraphQL
   * @param {string} query - Query GraphQL
   * @param {object} variables - Variables de la query
   * @returns {Promise<any>}
   */
  async query(query, variables = {}) {
    const response = await fetch(`${STRAPI_URL}/graphql`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(STRAPI_TOKEN && { Authorization: `Bearer ${STRAPI_TOKEN}` }),
      },
      body: JSON.stringify({ query, variables }),
    });

    if (!response.ok) {
      throw new Error(`GraphQL request failed: ${response.statusText}`);
    }

    const result = await response.json();

    if (result.errors) {
      throw new Error(result.errors.map((e) => e.message).join(", "));
    }

    return result.data;
  },

  /**
   * Ejecuta una mutation GraphQL
   * @param {string} mutation - Mutation GraphQL
   * @param {object} variables - Variables de la mutation
   * @returns {Promise<any>}
   */
  async mutate(mutation, variables = {}) {
    return this.query(mutation, variables);
  },
};
