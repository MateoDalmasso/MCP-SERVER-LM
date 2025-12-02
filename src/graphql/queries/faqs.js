// ============================================
// QUERIES
// ============================================

/**
 * Obtener todas las FAQs
 */
export const GET_FAQS = `
  query GetFaqs {
    faq {
      data {
        attributes {
          items(pagination: { limit: 40 }) {
            title
            content
          }
        }
      }
    }
  }
`;
