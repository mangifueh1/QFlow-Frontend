/**
 * ==============================================================================
 * QFLOW CENTRAL URL & APP CONFIGURATION
 * ==============================================================================
 * All backend endpoints, dashboard URLs, contact numbers, and external links are
 * defined here in ONE central place.
 *
 * When you need to update or deploy URLs, change the values below.
 * You do NOT need to search through or edit any HTML or JS files across the project!
 * ==============================================================================
 */

const QFLOW_URLS = {
  // ---------------------------------------------------------------------------
  // 1. BACKEND API BASE URL
  // ---------------------------------------------------------------------------
  // Local development backend: "http://localhost:3000/api/v1"
  // Production backend: "https://api.qflow.cm/api/v1"
  apiBaseUrl: (typeof window !== "undefined" && (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"))
    ? "http://localhost:3000/api/v1"
    : "https://api.qflow.cm/api/v1",

  // ---------------------------------------------------------------------------
  // 2. FLUTTER WEB BUSINESS DASHBOARD URL
  // ---------------------------------------------------------------------------
  // Local development dashboard: "http://localhost:5173/dashboard"
  // Production dashboard: "https://dashboard.qflow.cm"
  dashboardUrl: "/dashboard/",

  // ---------------------------------------------------------------------------
  // 3. WHATSAPP & SALES CONTACT
  // ---------------------------------------------------------------------------
  whatsappNumber: "+237 673 926 438",
  whatsappSalesUrl: "https://wa.me/237673926438?text=Hello%20QFlow%2C%20I%20would%20like%20to%20discuss%20your%20business%20plans.",

  // ---------------------------------------------------------------------------
  // 4. SUPPORT & CONTACT CHANNELS
  // ---------------------------------------------------------------------------
  supportEmail: "support@qflow.cm",
  salesEmail: "sales@qflow.cm",

  // ---------------------------------------------------------------------------
  // 5. LOCAL STORAGE KEYS (Client-side Session)
  // ---------------------------------------------------------------------------
  tokenKey: "qflow_auth_token",
  businessKey: "qflow_business_info",
  userKey: "qflow_user_info",
  planKey: "qflow_selected_plan"
};

// Make available globally on window
if (typeof window !== "undefined") {
  window.QFLOW_URLS = QFLOW_URLS;
  window.QFLOW_CONFIG = QFLOW_URLS; // Backward compatibility alias
}

// Support Node/CommonJS environments if ever imported
if (typeof module !== "undefined" && module.exports) {
  module.exports = QFLOW_URLS;
}
