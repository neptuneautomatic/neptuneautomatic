export interface ThankYouConfig {
  type: string;
  leadCategory: string;
  badge: string;
  title: string;
  subtitle: string;
  nextSteps: string[];
  primaryCta: { label: string; href: string };
  secondaryCta: { label: string; href: string };
}

export const THANK_YOU_CONFIGS: Record<string, ThankYouConfig> = {
  contact: {
    type: 'contact',
    leadCategory: 'contact_enquiry_lead',
    badge: 'Contact Enquiry Logged',
    title: 'Thank You for Contacting Neptune Automatic',
    subtitle:
      'Your technical enquiry has been assigned to our regional engineering desk. Expect a call or email response within 2 business hours.',
    nextSteps: [
      'A regional sales & sizing engineer reviews your site requirements.',
      'We share tailored product options, layout inputs, and commercial pricing.',
      'For urgent projects, reach our hotline directly at +91 8010 807 000.',
    ],
    primaryCta: { label: 'Explore Product Portfolio', href: '/products' },
    secondaryCta: { label: 'Return to Home', href: '/' },
  },
  quote: {
    type: 'quote',
    leadCategory: 'product_quote_lead',
    badge: 'Quotation Request Confirmed',
    title: 'Thank You — Your Quote Request Is Confirmed',
    subtitle:
      'Our systems engineering team has received your product enquiry and is preparing formal pricing and technical recommendations.',
    nextSteps: [
      'Check your email inbox for your official Reference ID confirmation.',
      'Our systems engineer will verify lane width, duty cycle, and integration needs.',
      'You will receive an itemized quotation & delivery schedule within 1 business day.',
    ],
    primaryCta: { label: 'Browse More Hardware', href: '/products' },
    secondaryCta: { label: 'View Client Deployments', href: '/clientele' },
  },
  datasheet: {
    type: 'datasheet',
    leadCategory: 'datasheet_download_lead',
    badge: 'Email Verified & Request Logged',
    title: 'Thank You — Your Datasheet Request Is Confirmed',
    subtitle:
      'Your email has been verified and our team has been notified. Our team will share the technical datasheet soon to your verified email. The datasheet downloading feature will be enabled soon.',
    nextSteps: [
      'Your request details and product focus have been routed to our technical team.',
      'Our team will share the technical datasheet soon directly to your verified email.',
      'The direct datasheet downloading feature will be enabled soon on the website.',
    ],
    primaryCta: { label: 'Explore All Products', href: '/products' },
    secondaryCta: { label: 'Contact Engineering Team', href: '/contact' },
  },
  'tender-cad': {
    type: 'tender-cad',
    leadCategory: 'tender_cad_lead',
    badge: 'CAD & Tender Request Logged',
    title: 'Thank You — CAD & Tender Request Received',
    subtitle:
      'Our civil and tender documentation engineering unit has logged your request for DWG drawings and BOQ specifications.',
    nextSteps: [
      'An application engineer is assembling the AutoCAD foundation drawings and specs.',
      'Compliance certificates and civil ducting layouts will be emailed to you.',
      'For tender deadline priority, call +91 8010 807 000.',
    ],
    primaryCta: { label: 'Back to Products', href: '/products' },
    secondaryCta: { label: 'Return to Home', href: '/' },
  },
  rfq: {
    type: 'rfq',
    leadCategory: 'rfq_basket_lead',
    badge: 'Multi-Product RFQ Submitted',
    title: 'Thank You — Quotation Basket (RFQ) Received',
    subtitle:
      'Your multi-product Bill of Quantities (BOQ) and site configuration details have been routed to Neptune Commercial Proposals.',
    nextSteps: [
      'Your quotation reference confirmation has been dispatched to your email.',
      'Our proposal engineers will bundle hardware pricing and turnkey installation SLA.',
      'Continue browsing our catalog or contact our enterprise desk for priority tenders.',
    ],
    primaryCta: { label: 'Continue Browsing Products', href: '/products' },
    secondaryCta: { label: 'Contact Enterprise Desk', href: '/contact' },
  },
  'event-registration': {
    type: 'event-registration',
    leadCategory: 'event_registration_lead',
    badge: 'Expo Meeting Pass Confirmed',
    title: 'Thank You — Your Event Registration Is Confirmed',
    subtitle:
      'Our exhibition team has reserved your priority consultation slot at the Neptune Automatic pavilion.',
    nextSteps: [
      'Check your inbox for your booth location and exhibition pass details.',
      'Our senior specialists will arrange live product demonstrations for your visit.',
      'Explore our upcoming and past trade expos on the Events timeline.',
    ],
    primaryCta: { label: 'View All Events', href: '/events' },
    secondaryCta: { label: 'Explore Products', href: '/products' },
  },
  newsletter: {
    type: 'newsletter',
    leadCategory: 'newsletter_subscriber_lead',
    badge: 'Subscription Active',
    title: 'Thank You for Subscribing to Neptune Insights',
    subtitle:
      'Welcome aboard! We have dispatched our latest engineering blog digest directly to your inbox and subscribed you to upcoming publications.',
    nextSteps: [
      'Check your inbox for our promotional digest of newly published engineering blogs.',
      'You will automatically receive alerts whenever new automation guides go live.',
      'Explore our newest articles directly on our Engineering Blogs hub.',
    ],
    primaryCta: { label: 'Read Engineering Blogs', href: '/blogs' },
    secondaryCta: { label: 'Explore Solutions', href: '/products' },
  },
  careers: {
    type: 'careers',
    leadCategory: 'careers_application_lead',
    badge: 'Application Submitted',
    title: 'Thank You for Applying to Neptune Automatic',
    subtitle:
      'Our Talent Acquisition and Engineering Leadership team has received your application and will review your profile carefully.',
    nextSteps: [
      'Shortlisted candidates are contacted by HR within 3 to 5 business days.',
      'Technical interviews focus on field automation, embedded systems, or turnkey EPC.',
      'Explore our engineering milestones and leadership while you wait.',
    ],
    primaryCta: { label: 'About Neptune Automatic', href: '/why-neptune' },
    secondaryCta: { label: 'Explore Products', href: '/products' },
  },
  'chat-lead': {
    type: 'chat-lead',
    leadCategory: 'ai_assistant_lead',
    badge: 'AI Consultation Registered',
    title: 'Thank You — Your Details Are Registered',
    subtitle:
      'Your consultation details have been logged with our systems engineering desk. You can continue chatting anytime using the assistant widget.',
    nextSteps: [
      'Our engineering team has a copy of your project inquiry.',
      'Use the floating Ask Neptune AI button anytime for instant sizing answers.',
      'Or browse detailed datasheets across our product divisions.',
    ],
    primaryCta: { label: 'Browse Product Catalog', href: '/products' },
    secondaryCta: { label: 'Return to Home', href: '/' },
  },
  enquiry: {
    type: 'enquiry',
    leadCategory: 'general_lead',
    badge: 'Submission Received',
    title: 'Thank You for Reaching Out to Neptune Automatic',
    subtitle:
      'We have received your submission and routed it to the right engineering specialist at Neptune Automatic.',
    nextSteps: [
      'Confirmation details have been sent to your email address.',
      'A dedicated representative will connect with you shortly.',
      'Need immediate assistance? Call +91 8010 807 000.',
    ],
    primaryCta: { label: 'Explore Products', href: '/products' },
    secondaryCta: { label: 'Return to Home', href: '/' },
  },
};
