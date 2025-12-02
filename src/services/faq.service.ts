import { graphqlClient } from "../graphql/client.js";
import { GET_FAQS } from "../graphql/queries/faqs.js";
import type { FAQ } from "../types/index.js";

interface FAQItem {
  title: string;
  content: string;
}

interface FAQsResponse {
  faq?: {
    data: {
      attributes: {
        items: FAQItem[];
      };
    };
  };
}

export const FaqService = {
  /**
   * Get all FAQs
   */
  async getAllFaqs(): Promise<FAQ[]> {
    const data = await graphqlClient.query<FAQsResponse>(GET_FAQS);

    const items = data.faq?.data?.attributes?.items || [];

    return items.map((faq) => ({
      title: faq.title,
      content: this.stripHtml(faq.content),
    }));
  },

  /**
   * Search FAQs by keywords
   */
  async searchFaq(query: string): Promise<FAQ[]> {
    const faqs = await this.getAllFaqs();

    // Normalize query
    const normalizedQuery = this.normalizeText(query);
    const queryWords = normalizedQuery.split(/\s+/).filter((w) => w.length > 2);

    if (queryWords.length === 0) {
      return faqs;
    }

    // Calculate relevance score for each FAQ
    const scoredFaqs = faqs.map((faq) => {
      const titleNormalized = this.normalizeText(faq.title);
      const contentNormalized = this.normalizeText(faq.content);

      let score = 0;

      for (const word of queryWords) {
        // Title match is worth more
        if (titleNormalized.includes(word)) {
          score += 3;
        }
        // Content match
        if (contentNormalized.includes(word)) {
          score += 1;
        }
      }

      return { ...faq, score };
    });

    // Filter and sort by relevance
    return scoredFaqs
      .filter((faq) => faq.score > 0)
      .sort((a, b) => b.score - a.score);
  },

  /**
   * Normalize text for search
   */
  normalizeText(text: string | null | undefined): string {
    if (!text) return "";
    return text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") // Remove accents
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  },

  /**
   * Remove HTML tags
   */
  stripHtml(html: string | null | undefined): string {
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
