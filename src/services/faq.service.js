import { graphqlClient } from "../graphql/client.js";
import { GET_FAQS } from "../graphql/queries/faqs.js";

export const FaqService = {
  /**
   * Obtiene todas las FAQs
   */
  async getAllFaqs() {
    const data = await graphqlClient.query(GET_FAQS);

    const items = data.faq?.data?.attributes?.items || [];

    return items.map((faq) => ({
      title: faq.title,
      content: this.stripHtml(faq.content),
    }));
  },

  /**
   * Busca FAQs por palabras clave
   */
  async searchFaq(query) {
    const faqs = await this.getAllFaqs();

    // Normalizar la consulta
    const normalizedQuery = this.normalizeText(query);
    const queryWords = normalizedQuery.split(/\s+/).filter((w) => w.length > 2);

    if (queryWords.length === 0) {
      return faqs;
    }

    // Calcular score de relevancia para cada FAQ
    const scoredFaqs = faqs.map((faq) => {
      const titleNormalized = this.normalizeText(faq.title);
      const contentNormalized = this.normalizeText(faq.content);

      let score = 0;

      for (const word of queryWords) {
        // Coincidencia en título vale más
        if (titleNormalized.includes(word)) {
          score += 3;
        }
        // Coincidencia en contenido
        if (contentNormalized.includes(word)) {
          score += 1;
        }
      }

      return { ...faq, score };
    });

    // Filtrar y ordenar por relevancia
    return scoredFaqs
      .filter((faq) => faq.score > 0)
      .sort((a, b) => b.score - a.score);
  },

  /**
   * Normaliza texto para búsqueda
   */
  normalizeText(text) {
    if (!text) return "";
    return text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") // Quitar acentos
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  },

  /**
   * Elimina tags HTML
   */
  stripHtml(html) {
    if (!html) return "";
    return html
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/\s+/g, " ")
      .trim();
  },
};
