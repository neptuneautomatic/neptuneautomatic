// Event Registry, Schema Definitions and Feature Inventory for Neptune Website Intelligence

export interface EventDefinition {
  name: string;
  category: 'navigation' | 'interaction' | 'form' | 'search' | 'product' | 'ai' | 'download' | 'error' | 'conversion' | 'system';
  action: string;
  description: string;
  expectedParams: string[];
  isConversion?: boolean;
}

export const EVENT_REGISTRY: Record<string, EventDefinition> = {
  // Navigation & Lifecycle
  page_view: {
    name: 'page_view',
    category: 'navigation',
    action: 'view',
    description: 'Triggered when a page loads or route changes',
    expectedParams: ['pageUrl', 'pageTitle', 'referrer'],
  },
  page_leave: {
    name: 'page_leave',
    category: 'navigation',
    action: 'leave',
    description: 'Triggered when visitor leaves or navigates away from a page',
    expectedParams: ['pageUrl', 'dwellTimeSeconds', 'maxScrollDepth'],
  },
  scroll_milestone: {
    name: 'scroll_milestone',
    category: 'interaction',
    action: 'scroll',
    description: 'Triggered at scroll depth milestones (25%, 50%, 75%, 100%)',
    expectedParams: ['pageUrl', 'depthPercentage'],
  },

  // Interactions & Navigation Clicks
  button_click: {
    name: 'button_click',
    category: 'interaction',
    action: 'click',
    description: 'Click on a button or interactive element',
    expectedParams: ['elementId', 'elementText', 'pageUrl'],
  },
  cta_click: {
    name: 'cta_click',
    category: 'interaction',
    action: 'click',
    description: 'Click on a primary call-to-action (e.g. Request Quote, Explore, Contact)',
    expectedParams: ['elementId', 'elementText', 'targetUrl', 'pageUrl'],
  },
  menu_click: {
    name: 'menu_click',
    category: 'navigation',
    action: 'click',
    description: 'Navigation menu or footer link clicked',
    expectedParams: ['menuLabel', 'targetUrl'],
  },
  dead_click: {
    name: 'dead_click',
    category: 'interaction',
    action: 'click',
    description: 'Click on an unlinked or non-interactive element indicating user confusion',
    expectedParams: ['elementTag', 'elementText', 'xPercent', 'yPercent'],
  },

  // Downloads & Media
  file_download: {
    name: 'file_download',
    category: 'download',
    action: 'download',
    description: 'Brochure, CAD drawing, technical datasheet or specification download',
    expectedParams: ['fileName', 'fileUrl', 'productSlug'],
    isConversion: true,
  },
  datasheet_download: {
    name: 'datasheet_download',
    category: 'download',
    action: 'download',
    description: 'Official engineering datasheet or technical specification download after verified lead form',
    expectedParams: ['product', 'modelCode', 'fileName', 'url'],
    isConversion: true,
  },
  video_play: {
    name: 'video_play',
    category: 'interaction',
    action: 'play',
    description: 'Video demonstration or showcase play initiated',
    expectedParams: ['videoTitle', 'videoUrl'],
  },

  // Products & Hardware Catalog
  product_view: {
    name: 'product_view',
    category: 'product',
    action: 'view',
    description: 'Product detail or specification page viewed',
    expectedParams: ['productSlug', 'productName', 'categorySlug', 'division'],
  },
  category_view: {
    name: 'category_view',
    category: 'product',
    action: 'view',
    description: 'Product hardware category archive viewed',
    expectedParams: ['categorySlug', 'categoryName', 'division'],
  },
  product_spec_tab: {
    name: 'product_spec_tab',
    category: 'product',
    action: 'click',
    description: 'Technical specifications, fast facts, or CAD tabs clicked',
    expectedParams: ['productSlug', 'tabName'],
  },
  cart_add_item: {
    name: 'cart_add_item',
    category: 'product',
    action: 'add_to_cart',
    description: 'Product model added to quotation request drawer',
    expectedParams: ['productSlug', 'productName', 'quantity'],
  },

  // Forms & Conversions
  form_view: {
    name: 'form_view',
    category: 'form',
    action: 'view',
    description: 'Enquiry or quotation form viewed in viewport or modal opened',
    expectedParams: ['formSlug', 'pageUrl'],
  },
  form_start: {
    name: 'form_start',
    category: 'form',
    action: 'start',
    description: 'First field interacted with in an enquiry form',
    expectedParams: ['formSlug', 'fieldId', 'pageUrl'],
  },
  form_field_focus: {
    name: 'form_field_focus',
    category: 'form',
    action: 'focus',
    description: 'User focused on a specific form input field (field name only, NO values)',
    expectedParams: ['formSlug', 'fieldId'],
  },
  form_validation_error: {
    name: 'form_validation_error',
    category: 'form',
    action: 'error',
    description: 'Form submission blocked due to invalid input',
    expectedParams: ['formSlug', 'fieldId', 'errorReason'],
  },
  form_submit: {
    name: 'form_submit',
    category: 'conversion',
    action: 'submit',
    description: 'Enquiry or RFQ form successfully submitted',
    expectedParams: ['formSlug', 'submissionId', 'pageUrl'],
    isConversion: true,
  },
  form_abandon: {
    name: 'form_abandon',
    category: 'form',
    action: 'abandon',
    description: 'Form was started but user left the page without submitting',
    expectedParams: ['formSlug', 'lastInteractedField', 'timeSpentSeconds'],
  },

  // Search
  search_query: {
    name: 'search_query',
    category: 'search',
    action: 'query',
    description: 'Internal catalog or keyword search performed',
    expectedParams: ['queryText', 'resultCount', 'categoryFilter'],
  },
  search_result_click: {
    name: 'search_result_click',
    category: 'search',
    action: 'click',
    description: 'Search result item clicked',
    expectedParams: ['queryText', 'resultPosition', 'targetUrl'],
  },

  // AI Assistant Chatbot
  ai_chat_open: {
    name: 'ai_chat_open',
    category: 'ai',
    action: 'open',
    description: 'AI access automation specialist chatbot opened',
    expectedParams: ['pageUrl'],
  },
  ai_chat_message: {
    name: 'ai_chat_message',
    category: 'ai',
    action: 'message',
    description: 'Message exchange in AI specialist chat (metadata only, sanitized)',
    expectedParams: ['sender', 'messageLength', 'suggestedPromptUsed'],
  },
  ai_recommendation_click: {
    name: 'ai_recommendation_click',
    category: 'ai',
    action: 'click',
    description: 'Visitor clicked an automated product recommendation link in AI chat',
    expectedParams: ['productUrl', 'recommendationLabel'],
  },
  ai_lead_capture: {
    name: 'ai_lead_capture',
    category: 'conversion',
    action: 'lead_capture',
    description: 'Visitor identified themselves via AI chat specialist gate',
    expectedParams: ['submissionId', 'city'],
    isConversion: true,
  },

  // External & Contact Quick-Links
  whatsapp_click: {
    name: 'whatsapp_click',
    category: 'conversion',
    action: 'click',
    description: 'Direct WhatsApp engineering chat initiated',
    expectedParams: ['pageUrl', 'targetNumber'],
    isConversion: true,
  },
  phone_call_click: {
    name: 'phone_call_click',
    category: 'conversion',
    action: 'click',
    description: 'Direct phone dial button clicked',
    expectedParams: ['pageUrl', 'phoneNumber'],
    isConversion: true,
  },
  email_click: {
    name: 'email_click',
    category: 'conversion',
    action: 'click',
    description: 'Direct mailto email link clicked',
    expectedParams: ['pageUrl', 'emailAddress'],
    isConversion: true,
  },

  // Technical & System Errors
  javascript_error: {
    name: 'javascript_error',
    category: 'error',
    action: 'error',
    description: 'Unhandled client-side runtime script exception',
    expectedParams: ['message', 'pageUrl', 'line', 'column'],
  },
  api_error: {
    name: 'api_error',
    category: 'error',
    action: 'error',
    description: 'Failed API network request or 4xx/5xx status',
    expectedParams: ['endpoint', 'statusCode', 'statusText'],
  },
  page_not_found: {
    name: 'page_not_found',
    category: 'error',
    action: '404',
    description: 'Visitor landed on non-existent 404 URL',
    expectedParams: ['attemptedUrl', 'referrer'],
  },
};

// Website Feature Inventory for Tracking Coverage Monitoring
export interface FeatureInventoryItem {
  featureKey: string;
  name: string;
  category: 'lead_gen' | 'discovery' | 'hardware_specs' | 'support' | 'checkout' | 'navigation';
  pageOrPattern: string;
  expectedEvent: string;
  description: string;
}

export const FEATURE_INVENTORY: FeatureInventoryItem[] = [
  {
    featureKey: 'rfq_cart_drawer',
    name: 'Quotation Request Cart Drawer',
    category: 'checkout',
    pageOrPattern: 'global',
    expectedEvent: 'cart_add_item',
    description: 'Multi-item industrial RFQ quotation cart slide-over drawer',
  },
  {
    featureKey: 'ai_assistant_chat',
    name: 'AI Access Specialist Chatbot',
    category: 'support',
    pageOrPattern: 'global',
    expectedEvent: 'ai_chat_open',
    description: 'Interactive AI engineering consultant in floating actions container',
  },
  {
    featureKey: 'search_modal',
    name: 'Quick Catalog Search Modal',
    category: 'discovery',
    pageOrPattern: 'global',
    expectedEvent: 'search_query',
    description: 'Instant keyboard-shortcut modal for searching hardware models and specs',
  },
  {
    featureKey: 'quote_modal',
    name: 'Direct Quotation Modal',
    category: 'lead_gen',
    pageOrPattern: 'global',
    expectedEvent: 'form_view',
    description: 'Single-product direct RFQ modal popped from product cards and headers',
  },
  {
    featureKey: 'brochure_download_engine',
    name: 'Technical Datasheet Downloads',
    category: 'hardware_specs',
    pageOrPattern: '/products/*',
    expectedEvent: 'file_download',
    description: 'Direct PDF datasheet, CAD layout and brochure download buttons',
  },
  {
    featureKey: 'contact_form_landing',
    name: 'Main Turnkey Contact & Enquiry Form',
    category: 'lead_gen',
    pageOrPattern: '/contact',
    expectedEvent: 'form_submit',
    description: 'Commercial enterprise consultation inquiry form on /contact',
  },
  {
    featureKey: 'whatsapp_quick_chat',
    name: 'Direct WhatsApp Engineering Connect',
    category: 'lead_gen',
    pageOrPattern: 'global',
    expectedEvent: 'whatsapp_click',
    description: 'Direct instant messenger connection to technical sales desk',
  },
  {
    featureKey: 'phone_call_action',
    name: 'Direct Phone Dial Action',
    category: 'lead_gen',
    pageOrPattern: 'global',
    expectedEvent: 'phone_call_click',
    description: 'One-touch telephony dialer for immediate site support',
  },
  {
    featureKey: 'product_specs_accordion',
    name: 'Product Engineering Specifications Grid',
    category: 'hardware_specs',
    pageOrPattern: '/products/*',
    expectedEvent: 'product_spec_tab',
    description: 'Interactive hardware specs, duty cycle and dimension cards',
  },
  {
    featureKey: 'video_showcase_modal',
    name: 'Hardware Crash Test Video Player',
    category: 'hardware_specs',
    pageOrPattern: 'global',
    expectedEvent: 'video_play',
    description: 'High-speed impact crash test and drive-through demonstration videos',
  },
];

// Helper to validate incoming event against schema
export function validateEventPayload(event: any): { valid: boolean; error?: string } {
  if (!event || typeof event !== 'object') {
    return { valid: false, error: 'Event payload must be an object' };
  }
  if (!event.eventName || typeof event.eventName !== 'string') {
    return { valid: false, error: 'eventName is required and must be a string' };
  }
  if (!event.sessionId || typeof event.sessionId !== 'string') {
    return { valid: false, error: 'sessionId is required' };
  }
  if (!event.visitorId || typeof event.visitorId !== 'string') {
    return { valid: false, error: 'visitorId is required' };
  }
  if (!event.pageUrl || typeof event.pageUrl !== 'string') {
    return { valid: false, error: 'pageUrl is required' };
  }

  // Sanitize length constraints to prevent DOS
  if (event.eventName.length > 80) return { valid: false, error: 'eventName exceeds 80 characters' };
  if (event.pageUrl.length > 2000) return { valid: false, error: 'pageUrl exceeds length limit' };

  return { valid: true };
}
