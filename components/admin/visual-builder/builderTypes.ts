export type WidgetType =
  // Basic Widgets (18)
  | 'heading'
  | 'text'
  | 'image'
  | 'image_gallery'
  | 'video'
  | 'icon'
  | 'icon_box'
  | 'button'
  | 'divider'
  | 'spacer'
  | 'html'
  | 'shortcode'
  | 'google_maps'
  | 'social_icons'
  | 'image_carousel'
  | 'icon_list'
  | 'star_rating'
  | 'counter'
  // Content Widgets (20)
  | 'posts_grid'
  | 'posts_list'
  | 'related_posts'
  | 'blog_carousel'
  | 'blog_category_listing'
  | 'breadcrumbs'
  | 'author_box'
  | 'author_biography'
  | 'table_of_contents'
  | 'faq'
  | 'tabs'
  | 'toggle'
  | 'testimonial'
  | 'testimonial_carousel'
  | 'team_members'
  | 'logo_carousel'
  | 'cta_section'
  | 'pricing_table'
  | 'progress_bar'
  | 'search_bar'
  // Product Widgets (13)
  | 'product_grid'
  | 'product_carousel'
  | 'product_image'
  | 'product_gallery'
  | 'product_title'
  | 'product_description'
  | 'product_specs'
  | 'product_features'
  | 'product_category'
  | 'related_products'
  | 'product_enquiry_btn'
  | 'product_download_btn'
  | 'product_comparison'
  // Event Widgets (8)
  | 'event_listing'
  | 'event_calendar'
  | 'event_details'
  | 'event_date'
  | 'event_venue'
  | 'event_gallery'
  | 'event_registration_btn'
  | 'related_events'
  // Form Widgets (5)
  | 'form'
  | 'contact_form'
  | 'enquiry_form'
  | 'newsletter_form'
  | 'registration_form'
  // Header/Footer & Legacy Showcase Widgets
  | 'site_logo'
  | 'nav_menu'
  | 'hero'
  | 'feature_card'
  | 'cards_grid';

export type BuilderDevice = 'desktop' | 'tablet' | 'mobile';

export interface ResponsiveStyleOverrides {
  fontSize?: string;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  width?: string;
  maxWidth?: string;
  minHeight?: string;
  paddingTop?: string;
  paddingRight?: string;
  paddingBottom?: string;
  paddingLeft?: string;
  marginTop?: string;
  marginRight?: string;
  marginBottom?: string;
  marginLeft?: string;
  flexDirection?: 'row' | 'column' | 'row-reverse' | 'column-reverse';
  order?: string;
  display?: string;
  hidden?: boolean;
}

export interface ElementStyle {
  // Typography
  fontSize?: string;
  fontWeight?: string;
  fontFamily?: string;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  textColor?: string;
  lineHeight?: string;
  letterSpacing?: string;

  // Background & Overlay
  backgroundColor?: string;
  backgroundGradient?: string;
  backgroundImage?: string;
  backgroundVideoUrl?: string;
  backgroundOpacity?: number;
  opacity?: string;
  overflow?: string;

  // Interactive Hover
  hoverBackgroundColor?: string;
  hoverTextColor?: string;

  // Flexbox & Grid Container Layout
  display?: 'block' | 'flex' | 'grid' | 'inline-flex' | 'none';
  flexDirection?: 'row' | 'column' | 'row-reverse' | 'column-reverse';
  justifyContent?: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly';
  alignItems?: 'stretch' | 'flex-start' | 'center' | 'flex-end' | 'baseline';
  flexWrap?: 'nowrap' | 'wrap' | 'wrap-reverse';
  gridTemplateColumns?: string;
  gap?: string;
  columnGap?: string;
  rowGap?: string;

  // Spacing
  paddingTop?: string;
  paddingRight?: string;
  paddingBottom?: string;
  paddingLeft?: string;
  marginTop?: string;
  marginRight?: string;
  marginBottom?: string;
  marginLeft?: string;

  // Border & Shadows
  borderWidth?: string;
  borderStyle?: 'none' | 'solid' | 'dashed' | 'dotted';
  borderColor?: string;
  borderRadius?: string;
  boxShadow?: string;

  // Dimensions & Positioning
  width?: string;
  maxWidth?: string;
  minHeight?: string;
  position?: 'static' | 'relative' | 'absolute' | 'sticky';
  zIndex?: string;
  top?: string;
  right?: string;
  bottom?: string;
  left?: string;

  // Responsive Visibility & Effects
  hideOnDesktop?: boolean;
  hideOnTablet?: boolean;
  hideOnMobile?: boolean;
  motionEffect?: 'none' | 'fade-up' | 'fade-in' | 'zoom-in' | 'slide-left';
  responsive?: {
    tablet?: ResponsiveStyleOverrides;
    mobile?: ResponsiveStyleOverrides;
  };

  // Custom CSS & Identifiers
  customCss?: string;
  cssId?: string;
  cssClass?: string;
}

export interface PageElement {
  id: string;
  type: WidgetType;
  title?: string;
  content: Record<string, any>;
  style: ElementStyle;
  customCss?: string;
  cssId?: string;
  cssClass?: string;
  isVisible?: boolean;
}

export interface PageColumn {
  id: string;
  widthPercent: number;
  elements: PageElement[];
  style?: ElementStyle;
}

export interface PageSection {
  id: string;
  layout: '1-col' | '2-col' | '3-col' | '4-col' | '1-2-col' | '2-1-col' | 'flex' | 'grid';
  containerWidth: 'boxed' | 'full';
  columns: PageColumn[];
  style: ElementStyle;
  customCss?: string;
  cssId?: string;
  cssClass?: string;
  title?: string;
  isGlobal?: boolean;
  globalTemplateId?: string;
}

export interface GlobalDesignTokens {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  textColor: string;
  backgroundColor: string;
  surfaceColor: string;
  headingFont: string;
  bodyFont: string;
  headingWeight: string;
  bodyWeight: string;
  h1Size: string;
  h2Size: string;
  bodySize: string;
  lineHeight: string;
  borderRadius: string;
  boxShadow: string;
  containerWidth: string;
  sectionGap: string;
}

export const DEFAULT_GLOBAL_DESIGN_TOKENS: GlobalDesignTokens = {
  primaryColor: '#01358b',
  secondaryColor: '#56ACDD',
  accentColor: '#D32628',
  textColor: '#1E293B',
  backgroundColor: '#FFFFFF',
  surfaceColor: '#F8FAFC',
  headingFont: "'IBM Plex Sans', sans-serif",
  bodyFont: "'IBM Plex Sans', sans-serif",
  headingWeight: '700',
  bodyWeight: '400',
  h1Size: '2.5rem',
  h2Size: '1.85rem',
  bodySize: '1rem',
  lineHeight: '1.7',
  borderRadius: '10px',
  boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
  containerWidth: '1280px',
  sectionGap: '32px',
};

export interface WidgetPaletteItem {
  type: WidgetType;
  label: string;
  category: 'Basic' | 'Content' | 'Products' | 'Events' | 'Forms' | 'Layout & Site';
  icon: string;
  description: string;
}

export const WIDGET_CATALOG: WidgetPaletteItem[] = [
  // Basic (18)
  { type: 'heading', label: 'Heading', category: 'Basic', icon: 'H', description: 'Section or hero title (H1-H6)' },
  { type: 'text', label: 'Text Editor', category: 'Basic', icon: '¶', description: 'Inline rich paragraph text' },
  { type: 'image', label: 'Image', category: 'Basic', icon: '🖼️', description: 'Responsive image with lightbox & ALT' },
  { type: 'image_gallery', label: 'Image Gallery', category: 'Basic', icon: '🧩', description: 'Multi-image grid showcase' },
  { type: 'video', label: 'Video', category: 'Basic', icon: '▶', description: 'YouTube, Vimeo or MP4 embed' },
  { type: 'icon', label: 'Icon', category: 'Basic', icon: '★', description: 'Styled vector/badge symbol' },
  { type: 'icon_box', label: 'Icon Box', category: 'Basic', icon: '◫', description: 'Icon with heading and description' },
  { type: 'button', label: 'Button', category: 'Basic', icon: '▣', description: 'CTA button with hover styles' },
  { type: 'divider', label: 'Divider', category: 'Basic', icon: '―', description: 'Horizontal separator line' },
  { type: 'spacer', label: 'Spacer', category: 'Basic', icon: '↕', description: 'Vertical spacing block' },
  { type: 'html', label: 'HTML Block', category: 'Basic', icon: '</>', description: 'Sanitized custom HTML embed' },
  { type: 'shortcode', label: 'Shortcode', category: 'Basic', icon: '[ ]', description: 'Dynamic CMS shortcode block' },
  { type: 'google_maps', label: 'Google Maps', category: 'Basic', icon: '📍', description: 'Embedded facility map' },
  { type: 'social_icons', label: 'Social Icons', category: 'Basic', icon: '🔗', description: 'Brand social profile links' },
  { type: 'image_carousel', label: 'Image Carousel', category: 'Basic', icon: '🎞️', description: 'Interactive image slide deck' },
  { type: 'icon_list', label: 'Icon List', category: 'Basic', icon: '☑', description: 'Checklist / feature bullet list' },
  { type: 'star_rating', label: 'Star Rating', category: 'Basic', icon: '⭐', description: 'Visual score indicator' },
  { type: 'counter', label: 'Counter', category: 'Basic', icon: '#', description: 'Animated KPI stat number' },

  // Content (20)
  { type: 'posts_grid', label: 'Posts Grid', category: 'Content', icon: '📰', description: 'Live published blog grid' },
  { type: 'posts_list', label: 'Posts List', category: 'Content', icon: '📃', description: 'Compact article feed list' },
  { type: 'related_posts', label: 'Related Posts', category: 'Content', icon: '📎', description: 'Cross-linked blog articles' },
  { type: 'blog_carousel', label: 'Blog Carousel', category: 'Content', icon: '⇄', description: 'Horizontal blog slider' },
  { type: 'blog_category_listing', label: 'Blog Categories', category: 'Content', icon: '🏷️', description: 'Live post category directory' },
  { type: 'breadcrumbs', label: 'Breadcrumbs', category: 'Content', icon: '›', description: 'Navigation trail breadcrumbs' },
  { type: 'author_box', label: 'Author Box', category: 'Content', icon: '👤', description: 'Author card with photo & links' },
  { type: 'author_biography', label: 'Author Bio', category: 'Content', icon: '✎', description: 'Detailed editorial bio panel' },
  { type: 'table_of_contents', label: 'Table of Contents', category: 'Content', icon: '☰', description: 'Auto page/post heading outline' },
  { type: 'faq', label: 'FAQ Accordion', category: 'Content', icon: '?', description: 'Expandable Q&A accordion' },
  { type: 'tabs', label: 'Tabs', category: 'Content', icon: '🗂️', description: 'Multi-tab content switcher' },
  { type: 'toggle', label: 'Toggle', category: 'Content', icon: '⌄', description: 'Collapsible details toggle' },
  { type: 'testimonial', label: 'Testimonial', category: 'Content', icon: '❝', description: 'Client quote & attribution' },
  { type: 'testimonial_carousel', label: 'Testimonials Slider', category: 'Content', icon: '💬', description: 'Interactive quote carousel' },
  { type: 'team_members', label: 'Team Members', category: 'Content', icon: '👥', description: 'Leadership / specialist cards' },
  { type: 'logo_carousel', label: 'Logo Carousel', category: 'Content', icon: '🏢', description: 'Live client logo strip from DB' },
  { type: 'cta_section', label: 'CTA Banner', category: 'Content', icon: '📣', description: 'High-contrast conversion block' },
  { type: 'pricing_table', label: 'Service / Plan Card', category: 'Content', icon: '📋', description: 'SLA / package comparison column' },
  { type: 'progress_bar', label: 'Progress Bar', category: 'Content', icon: '▬', description: 'Metric capability bar' },
  { type: 'search_bar', label: 'Search Bar', category: 'Content', icon: '🔍', description: 'Live site search box' },

  // Product (13)
  { type: 'product_grid', label: 'Product Grid', category: 'Products', icon: '📦', description: 'Live DB product catalog grid' },
  { type: 'product_carousel', label: 'Product Carousel', category: 'Products', icon: '🛒', description: 'Scrollable product deck' },
  { type: 'product_image', label: 'Product Image', category: 'Products', icon: '📷', description: 'Dynamic product visual frame' },
  { type: 'product_gallery', label: 'Product Gallery', category: 'Products', icon: '🖼️', description: 'Interactive thumbnail switcher' },
  { type: 'product_title', label: 'Product Title', category: 'Products', icon: 'T', description: 'Product name & model tag' },
  { type: 'product_description', label: 'Product Description', category: 'Products', icon: '📄', description: 'Detailed engineering copy' },
  { type: 'product_specs', label: 'Product Specs Table', category: 'Products', icon: '⚙', description: 'Key-value specification table' },
  { type: 'product_features', label: 'Product Features', category: 'Products', icon: '✓', description: 'Core product highlight bullets' },
  { type: 'product_category', label: 'Product Category', category: 'Products', icon: '📂', description: 'Category header & products link' },
  { type: 'related_products', label: 'Related Products', category: 'Products', icon: '⬡', description: 'Related hardware models strip' },
  { type: 'product_enquiry_btn', label: 'Enquiry Button', category: 'Products', icon: '✉', description: 'Triggers product quote drawer' },
  { type: 'product_download_btn', label: 'Download Datasheet', category: 'Products', icon: '⬇', description: 'Triggers OTP PDF datasheet flow' },
  { type: 'product_comparison', label: 'Product Comparison', category: 'Products', icon: '⚖', description: 'Side-by-side model spec matrix' },

  // Event (8)
  { type: 'event_listing', label: 'Event Listing', category: 'Events', icon: '📅', description: 'Live DB events showcase' },
  { type: 'event_calendar', label: 'Event Schedule Grid', category: 'Events', icon: '🗓️', description: 'Chronological expo timeline' },
  { type: 'event_details', label: 'Event Details Card', category: 'Events', icon: '📌', description: 'Summary card for an event' },
  { type: 'event_date', label: 'Event Date Badge', category: 'Events', icon: '🕒', description: 'Highlighted date/time badge' },
  { type: 'event_venue', label: 'Event Venue Box', category: 'Events', icon: '📍', description: 'Hall, booth & city block' },
  { type: 'event_gallery', label: 'Event Gallery', category: 'Events', icon: '🖼', description: 'Expo showcase photos' },
  { type: 'event_registration_btn', label: 'Event Registration CTA', category: 'Events', icon: '🎟️', description: 'Book meeting / pass button' },
  { type: 'related_events', label: 'Related Events', category: 'Events', icon: '↻', description: 'Upcoming exhibitions list' },

  // Forms (5)
  { type: 'contact_form', label: 'Contact Form', category: 'Forms', icon: '✉', description: 'Live CRM general enquiry form' },
  { type: 'enquiry_form', label: 'Enquiry / RFQ Form', category: 'Forms', icon: '📝', description: 'Live CRM product quotation form' },
  { type: 'newsletter_form', label: 'Newsletter Form', category: 'Forms', icon: '📬', description: 'Blog newsletter subscription' },
  { type: 'registration_form', label: 'Registration Form', category: 'Forms', icon: '🎫', description: 'Event / webinar attendee signup' },
  { type: 'form', label: 'Custom Form', category: 'Forms', icon: '🧾', description: 'Any saved Form Builder slug' },

  // Header, Footer & Legacy Showcase
  { type: 'hero', label: 'Hero Banner', category: 'Layout & Site', icon: '🌄', description: 'Full-width hero callout' },
  { type: 'feature_card', label: 'Feature Card', category: 'Layout & Site', icon: '🃏', description: 'Highlighted feature box' },
  { type: 'cards_grid', label: '3-Column Cards Grid', category: 'Layout & Site', icon: '▥', description: 'Three structured feature cards' },
  { type: 'site_logo', label: 'Site Logo', category: 'Layout & Site', icon: '🏛️', description: 'Header/Footer Neptune logo' },
  { type: 'nav_menu', label: 'Navigation Menu', category: 'Layout & Site', icon: '☰', description: 'Dynamic DB navigation links' },
];

export function generateDefaultId(prefix = 'elem'): string {
  return `${prefix}_${Math.random().toString(36).substring(2, 9)}`;
}

export function createDefaultWidget(type: WidgetType): PageElement {
  const id = generateDefaultId(type);

  switch (type) {
    case 'heading':
      return {
        id,
        type,
        title: 'Section Heading',
        content: { text: 'Engineered for High-Throughput Perimeter Automation', tag: 'h2' },
        style: { fontSize: '2rem', fontWeight: '800', textAlign: 'left', textColor: '#0A1128', lineHeight: '1.25', marginBottom: '1rem' },
      };

    case 'text':
      return {
        id,
        type,
        title: 'Paragraph Text',
        content: { html: 'Neptune Automatic designs and manufactures industrial automated boom barriers, crash-rated perimeter bollards, and intelligent FASTag parking systems.' },
        style: { fontSize: '1rem', fontWeight: '400', textAlign: 'left', textColor: '#475569', lineHeight: '1.7', marginBottom: '1.5rem' },
      };

    case 'button':
      return {
        id,
        type,
        title: 'Action Button',
        content: { label: 'Request Technical Quotation', url: '/contact', target: '_self', variant: 'primary', icon: '', iconPosition: 'left', size: 'md' },
        style: { backgroundColor: '#01358B', textColor: '#FFFFFF', hoverBackgroundColor: '#0A1128', fontSize: '0.95rem', fontWeight: '700', paddingTop: '12px', paddingBottom: '12px', paddingLeft: '24px', paddingRight: '24px', borderRadius: '6px', textAlign: 'left' },
      };

    case 'image':
      return {
        id,
        type,
        title: 'Image Banner',
        content: { url: '/assets/images/boom-barrier.png', alt: 'Neptune Automatic Security System', caption: '', linkUrl: '', lightbox: true, objectFit: 'cover', lazyLoad: true },
        style: { borderRadius: '12px', maxWidth: '100%' },
      };

    case 'image_gallery':
      return {
        id,
        type,
        title: 'Image Gallery',
        content: {
          images: [
            { url: '/assets/images/slide1-boom-barriers.webp', alt: 'Boom Barriers' },
            { url: '/assets/images/slide3-bollards.webp', alt: 'Crash Bollards' },
            { url: '/assets/images/slide4-parking-management.webp', alt: 'Smart Parking' },
          ],
          columns: 3,
        },
        style: { borderRadius: '10px', gap: '12px' },
      };

    case 'image_carousel':
      return {
        id,
        type,
        title: 'Image Carousel',
        content: {
          images: [
            { url: '/assets/images/slide1-boom-barriers.webp', caption: 'High-Speed Toll & Boom Barriers' },
            { url: '/assets/images/slide3-bollards.webp', caption: 'PAS 68 Crash-Rated Bollards' },
            { url: '/assets/images/slide4-parking-management.webp', caption: 'FASTag Smart Parking Systems' },
          ],
        },
        style: { borderRadius: '12px' },
      };

    case 'video':
      return {
        id,
        type,
        title: 'Video Embed',
        content: { videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ', title: 'Neptune Automatic Deployment Video' },
        style: { borderRadius: '12px', marginTop: '1rem', marginBottom: '1rem' },
      };

    case 'icon':
      return {
        id,
        type,
        title: 'Icon',
        content: { icon: '🛡️', label: 'PAS 68 Certified', size: '36px' },
        style: { textAlign: 'center', textColor: '#01358B' },
      };

    case 'icon_box':
      return {
        id,
        type,
        title: 'Icon Box',
        content: { icon: '⚡', heading: '100% Continuous Duty Cycle', text: 'Brushless DC actuation engineered for 10M+ trouble-free cycles.' },
        style: { backgroundColor: '#FFFFFF', paddingTop: '20px', paddingBottom: '20px', paddingLeft: '20px', paddingRight: '20px', borderRadius: '10px', borderWidth: '1px', borderStyle: 'solid', borderColor: '#E2E8F0' },
      };

    case 'icon_list':
      return {
        id,
        type,
        title: 'Icon List',
        content: { items: ['NPCI Certified FASTag & ANPR', 'Wiegand 26/34 & TCP/IP Control', 'IP65 Weather-Sealed Enclosure'] },
        style: { textColor: '#334155', fontSize: '0.95rem' },
      };

    case 'star_rating':
      return {
        id,
        type,
        title: 'Rating Indicator',
        content: { rating: 5, max: 5, label: 'Verified Quality Compliance' },
        style: { textColor: '#F59E0B', fontSize: '1.1rem' },
      };

    case 'counter':
      return {
        id,
        type,
        title: 'KPI Counter',
        content: { number: '5,000+', label: 'Enterprise Installations', prefix: '', suffix: '' },
        style: { textAlign: 'center', backgroundColor: '#F8FAFC', paddingTop: '24px', paddingBottom: '24px', borderRadius: '10px', textColor: '#01358B' },
      };

    case 'progress_bar':
      return {
        id,
        type,
        title: 'Progress Bar',
        content: { label: 'Local Make in India Engineering', percentage: 95, color: '#01358B' },
        style: { marginBottom: '1rem' },
      };

    case 'divider':
      return { id, type, title: 'Divider Line', content: {}, style: { borderWidth: '1px', borderStyle: 'solid', borderColor: '#E2E8F0', marginTop: '1.5rem', marginBottom: '1.5rem' } };

    case 'spacer':
      return { id, type, title: 'Spacer Gap', content: {}, style: { minHeight: '40px' } };

    case 'html':
      return {
        id,
        type,
        title: 'Custom HTML',
        content: { code: '<div style="padding:18px;background:#0A1128;color:#fff;border-radius:8px;">Custom Sanitized HTML Container</div>' },
        style: { marginBottom: '1rem' },
      };

    case 'shortcode':
      return { id, type, title: 'Shortcode', content: { shortcode: '[form slug="product-enquiry"]' }, style: {} };

    case 'google_maps':
      return {
        id,
        type,
        title: 'Google Maps',
        content: { query: 'Neptune Automatic Pvt. Ltd. Noida Uttar Pradesh', zoom: 14, height: '320px' },
        style: { borderRadius: '12px' },
      };

    case 'social_icons':
      return {
        id,
        type,
        title: 'Social Icons',
        content: {
          links: [
            { platform: 'LinkedIn', url: 'https://www.linkedin.com/company/neptune-automatic-pvt-ltd/' },
            { platform: 'YouTube', url: 'https://www.youtube.com/@NeptuneAutomatic' },
            { platform: 'Facebook', url: 'https://www.facebook.com/neptuneautomatic/' },
          ],
        },
        style: { display: 'flex', gap: '10px' },
      };

    case 'hero':
      return {
        id,
        type,
        title: 'Hero Banner',
        content: {
          badge: 'MAKE IN INDIA • SINCE 2005',
          heading: 'Intelligent Access Automation & Smart Parking Systems',
          subheading: 'Turnkey perimeter security, automatic boom barriers, crash-rated bollards, and FASTag parking automation trusted by India’s infrastructure.',
          primaryBtnText: 'Explore Product Catalog',
          primaryBtnUrl: '/products/access-automation',
          secondaryBtnText: 'Contact Engineering Team',
          secondaryBtnUrl: '/contact',
          backgroundImage: '/assets/images/hero-builder-default.jpg',
          overlayOpacity: 0.75,
        },
        style: { minHeight: '460px', paddingTop: '64px', paddingBottom: '64px', paddingLeft: '32px', paddingRight: '32px', textColor: '#FFFFFF', textAlign: 'center', borderRadius: '16px' },
      };

    case 'feature_card':
      return {
        id,
        type,
        title: 'Feature Card',
        content: {
          icon: '🛡️',
          badge: 'Heavy-Duty',
          title: 'Crash-Rated Security Bollards',
          description: 'M30 / K4 and K12 crash-tested bollards designed to neutralize vehicular threats at critical defense and airport facilities.',
          linkText: 'View Technical Specs →',
          linkUrl: '/products/crash-rated-barrier',
        },
        style: { backgroundColor: '#FFFFFF', paddingTop: '28px', paddingBottom: '28px', paddingLeft: '24px', paddingRight: '24px', borderRadius: '12px', borderWidth: '1px', borderStyle: 'solid', borderColor: '#E2E8F0' },
      };

    case 'cards_grid':
      return {
        id,
        type,
        title: '3-Column Cards Grid',
        content: {
          cards: [
            { icon: '🚧', title: 'Boom Barriers', description: '100% duty cycle, brushless DC barrier gates down to 0.8s opening speed.', link: '/products/automatic-boom-barrier' },
            { icon: '🅿️', title: 'Smart Parking Systems', description: 'Automated ticketing, ANPR cameras, and FASTag RFID cashless tolling.', link: '/products/parking-management-systems' },
            { icon: '🛑', title: 'Hydraulic Road Blockers', description: 'Heavy perimeter blockers certified to stop 50-tonne impact loads.', link: '/products/hydraulic-road-blocker' },
          ],
        },
        style: { marginTop: '1rem', marginBottom: '1rem' },
      };

    case 'posts_grid':
    case 'posts_list':
    case 'related_posts':
    case 'blog_carousel':
      return { id, type, title: 'Live Blog Widget', content: { count: 3, categorySlug: 'all', heading: 'Latest Engineering Insights' }, style: {} };

    case 'blog_category_listing':
      return { id, type, title: 'Blog Categories', content: { heading: 'Article Topics' }, style: {} };

    case 'breadcrumbs':
      return { id, type, title: 'Breadcrumbs', content: { trail: ['Home', 'Solutions'] }, style: { fontSize: '0.85rem', textColor: '#64748B' } };

    case 'author_box':
    case 'author_biography':
      return { id, type, title: 'Author Profile', content: { name: 'Neptune Engineering Desk', designation: 'Technical Editorial Team', bio: 'Systems specialists covering access automation, FASTag toll plazas, and HVM perimeter barriers.' }, style: { backgroundColor: '#F8FAFC', paddingTop: '20px', paddingBottom: '20px', paddingLeft: '20px', paddingRight: '20px', borderRadius: '10px' } };

    case 'table_of_contents':
      return { id, type, title: 'Table of Contents', content: { heading: 'In This Document', items: ['Overview', 'Technical Architecture', 'Compliance Standards'] }, style: {} };

    case 'faq':
    case 'toggle':
      return {
        id,
        type,
        title: 'FAQ / Toggle',
        content: {
          items: [
            { q: 'What warranty is provided with Neptune barriers?', a: 'All Neptune systems carry manufacturer warranty backed by pan-India 24/7 SLA maintenance.' },
            { q: 'Are barriers compatible with FASTag and ANPR?', a: 'Yes, via Wiegand 26/34, RS-485, and REST APIs.' },
          ],
        },
        style: { marginBottom: '1.5rem' },
      };

    case 'tabs':
      return {
        id,
        type,
        title: 'Tabs Panel',
        content: {
          tabs: [
            { label: 'Architecture', body: 'Heavy cold-rolled zinc-phosphated steel cabinet with brushless DC motor.' },
            { label: 'Integrations', body: 'Supports FASTag RFID, UHF readers, loop detectors, and ANPR cameras.' },
          ],
        },
        style: {},
      };

    case 'testimonial':
    case 'testimonial_carousel':
      return {
        id,
        type,
        title: 'Testimonial',
        content: {
          items: [
            { quote: 'Zero downtime across 18 high-traffic parking lanes powered by Neptune FASTag barriers.', author: 'Infrastructure Operations Head', company: 'Commercial Aviation Facility' },
          ],
        },
        style: { backgroundColor: '#F8FAFC', paddingTop: '24px', paddingBottom: '24px', paddingLeft: '24px', paddingRight: '24px', borderRadius: '12px' },
      };

    case 'team_members':
      return {
        id,
        type,
        title: 'Team / Leadership',
        content: {
          members: [
            { name: 'Mr. Deepak Kapoor', role: 'Founder & Managing Director', image: '/assets/images/logo.png' },
          ],
        },
        style: {},
      };

    case 'logo_carousel':
      return { id, type, title: 'Client Logos Strip', content: { heading: 'Trusted by Premier Indian Establishments', limit: 12 }, style: {} };

    case 'cta_section':
      return {
        id,
        type,
        title: 'Call to Action',
        content: { heading: 'Upgrade Your Perimeter Access Infrastructure', subheading: 'Request a free engineering site audit & BOQ consultation.', buttonText: 'Talk to an Engineer', buttonUrl: '/contact' },
        style: { backgroundColor: '#01358B', textColor: '#FFFFFF', paddingTop: '36px', paddingBottom: '36px', paddingLeft: '28px', paddingRight: '28px', borderRadius: '12px' },
      };

    case 'pricing_table':
      return {
        id,
        type,
        title: 'SLA / Service Plan',
        content: { title: 'Enterprise 24/7 SLA', price: 'Custom BOQ', period: 'Annual Contract', features: ['Preventive Bi-Annual Overhaul', '4-Hour Critical Response', 'Original OEM Spares'], buttonText: 'Request AMC Quote', buttonUrl: '/contact' },
        style: { backgroundColor: '#FFFFFF', paddingTop: '28px', paddingBottom: '28px', paddingLeft: '24px', paddingRight: '24px', borderRadius: '12px', borderWidth: '1px', borderStyle: 'solid', borderColor: '#E2E8F0' },
      };

    case 'search_bar':
      return { id, type, title: 'Search Bar', content: { placeholder: 'Search boom barriers, bollards, specs...' }, style: {} };

    case 'product_grid':
    case 'product_carousel':
    case 'related_products':
      return { id, type, title: 'Live Products Widget', content: { categorySlug: 'all', count: 4, heading: 'Access Automation Hardware' }, style: {} };

    case 'product_image':
    case 'product_gallery':
      return { id, type, title: 'Product Visual Gallery', content: { images: ['/assets/images/boom-barrier.png', '/assets/images/slide1-boom-barriers.webp'] }, style: {} };

    case 'product_title':
      return { id, type, title: 'Product Title', content: { name: 'Neptune Industrial Automation System', modelCode: 'NAPL-PRO' }, style: { fontSize: '2rem', fontWeight: '800', textColor: '#0A1128' } };

    case 'product_description':
      return { id, type, title: 'Product Description', content: { text: 'Industrial continuous-duty perimeter automation engineered for critical infrastructure security.' }, style: { textColor: '#475569' } };

    case 'product_specs':
      return { id, type, title: 'Specs Table', content: { specs: [{ key: 'Duty Cycle', value: '100% Continuous' }, { key: 'Power Supply', value: '230V AC / 24V BLDC' }] }, style: {} };

    case 'product_features':
      return { id, type, title: 'Product Features', content: { features: ['Anti-crushing obstacle detection', 'Emergency manual release key'] }, style: {} };

    case 'product_category':
      return { id, type, title: 'Category Showcase', content: { categorySlug: 'automatic-boom-barrier' }, style: {} };

    case 'product_enquiry_btn':
      return { id, type, title: 'Product Enquiry CTA', content: { label: 'Request Commercial Quotation', productName: 'Neptune Product' }, style: { backgroundColor: '#D32628', textColor: '#FFFFFF', borderRadius: '8px', paddingTop: '12px', paddingBottom: '12px', paddingLeft: '24px', paddingRight: '24px' } };

    case 'product_download_btn':
      return { id, type, title: 'Datasheet Download CTA', content: { label: 'Download Technical Datasheet (PDF)', productName: 'Neptune Product' }, style: { backgroundColor: '#01358B', textColor: '#FFFFFF', borderRadius: '8px', paddingTop: '12px', paddingBottom: '12px', paddingLeft: '24px', paddingRight: '24px' } };

    case 'product_comparison':
      return { id, type, title: 'Product Comparison Table', content: { categorySlug: 'automatic-boom-barrier', count: 3 }, style: {} };

    case 'event_listing':
    case 'event_calendar':
    case 'related_events':
      return { id, type, title: 'Live Events Showcase', content: { count: 4, heading: 'Upcoming Industry Exhibitions' }, style: {} };

    case 'event_details':
      return { id, type, title: 'Event Summary Card', content: { shortName: 'ELECRAMA 2027', date: 'Feb 13-17, 2027', venue: 'India Expo Mart, Greater Noida' }, style: { paddingTop: '20px', paddingBottom: '20px', paddingLeft: '20px', paddingRight: '20px', borderWidth: '1px', borderStyle: 'solid', borderColor: '#E2E8F0', borderRadius: '10px' } };

    case 'event_date':
      return { id, type, title: 'Event Date Badge', content: { date: 'February 13-17, 2027', time: '10:00 AM - 6:00 PM' }, style: { backgroundColor: '#EFF6FF', textColor: '#01358B', paddingTop: '10px', paddingBottom: '10px', paddingLeft: '16px', paddingRight: '16px', borderRadius: '8px' } };

    case 'event_venue':
      return { id, type, title: 'Event Venue Box', content: { venue: 'India Expo Centre & Mart', booth: 'Hall 4 • Stall A-16', city: 'Greater Noida' }, style: { backgroundColor: '#F8FAFC', paddingTop: '16px', paddingBottom: '16px', paddingLeft: '16px', paddingRight: '16px', borderRadius: '8px' } };

    case 'event_gallery':
      return { id, type, title: 'Event Gallery', content: { images: ['/assets/images/events-elecrama-2027-featured.png'] }, style: {} };

    case 'event_registration_btn':
      return { id, type, title: 'Event Registration CTA', content: { label: 'Schedule Stall Meeting', url: '/contact' }, style: { backgroundColor: '#01358B', textColor: '#FFFFFF', borderRadius: '8px', paddingTop: '12px', paddingBottom: '12px', paddingLeft: '24px', paddingRight: '24px' } };

    case 'form':
    case 'contact_form':
    case 'enquiry_form':
    case 'newsletter_form':
    case 'registration_form':
      return {
        id,
        type,
        title: type === 'newsletter_form' ? 'Newsletter Form' : type === 'registration_form' ? 'Registration Form' : 'Interactive Form',
        content: {
          formSlug: type === 'enquiry_form' ? 'product-enquiry' : type === 'newsletter_form' ? 'newsletter' : type === 'registration_form' ? 'event-registration' : 'contact-general',
          heading: type === 'newsletter_form' ? 'Subscribe to Engineering Insights' : 'Request Commercial Quotation',
          subheading: 'Our specialists respond within 24 business hours.',
          buttonText: 'Submit Request',
          successMessage: 'Submitted successfully! Reference sent to our team.',
        },
        style: { backgroundColor: '#FFFFFF', paddingTop: '28px', paddingBottom: '28px', paddingLeft: '24px', paddingRight: '24px', borderRadius: '12px', borderWidth: '1px', borderStyle: 'solid', borderColor: '#E2E8F0' },
      };

    case 'site_logo':
      return { id, type, title: 'Site Logo', content: { src: '/assets/images/neptune-logo.png', height: '42px', linkUrl: '/' }, style: {} };

    case 'nav_menu':
      return { id, type, title: 'Navigation Menu', content: { menuSlug: 'primary_header' }, style: { display: 'flex', gap: '20px' } };

    default:
      return { id, type, content: {}, style: {} };
  }
}

export function createDefaultSection(layout: PageSection['layout'] = '1-col'): PageSection {
  const sectionId = generateDefaultId('sec');
  let columns: PageColumn[] = [];

  switch (layout) {
    case '1-col':
    case 'flex':
      columns = [{ id: generateDefaultId('col'), widthPercent: 100, elements: [createDefaultWidget('heading'), createDefaultWidget('text')] }];
      break;
    case '2-col':
      columns = [
        { id: generateDefaultId('col'), widthPercent: 50, elements: [createDefaultWidget('heading'), createDefaultWidget('text'), createDefaultWidget('button')] },
        { id: generateDefaultId('col'), widthPercent: 50, elements: [createDefaultWidget('image')] },
      ];
      break;
    case '3-col':
    case 'grid':
      columns = [
        { id: generateDefaultId('col'), widthPercent: 33.333, elements: [createDefaultWidget('feature_card')] },
        { id: generateDefaultId('col'), widthPercent: 33.333, elements: [createDefaultWidget('feature_card')] },
        { id: generateDefaultId('col'), widthPercent: 33.333, elements: [createDefaultWidget('feature_card')] },
      ];
      break;
    case '4-col':
      columns = [
        { id: generateDefaultId('col'), widthPercent: 25, elements: [createDefaultWidget('counter')] },
        { id: generateDefaultId('col'), widthPercent: 25, elements: [createDefaultWidget('counter')] },
        { id: generateDefaultId('col'), widthPercent: 25, elements: [createDefaultWidget('counter')] },
        { id: generateDefaultId('col'), widthPercent: 25, elements: [createDefaultWidget('counter')] },
      ];
      break;
    case '1-2-col':
      columns = [
        { id: generateDefaultId('col'), widthPercent: 33.333, elements: [createDefaultWidget('heading'), createDefaultWidget('text')] },
        { id: generateDefaultId('col'), widthPercent: 66.666, elements: [createDefaultWidget('cards_grid')] },
      ];
      break;
    case '2-1-col':
      columns = [
        { id: generateDefaultId('col'), widthPercent: 66.666, elements: [createDefaultWidget('heading'), createDefaultWidget('text')] },
        { id: generateDefaultId('col'), widthPercent: 33.333, elements: [createDefaultWidget('feature_card')] },
      ];
      break;
  }

  return {
    id: sectionId,
    layout,
    containerWidth: 'boxed',
    columns,
    style: {
      paddingTop: '48px',
      paddingBottom: '48px',
      paddingLeft: '24px',
      paddingRight: '24px',
      backgroundColor: '#FFFFFF',
      gap: '24px',
    },
  };
}

export function getDefaultStarterSections(): PageSection[] {
  return [
    {
      id: generateDefaultId('sec_hero'),
      layout: '1-col',
      containerWidth: 'boxed',
      columns: [{ id: generateDefaultId('col'), widthPercent: 100, elements: [createDefaultWidget('hero')] }],
      style: { paddingTop: '24px', paddingBottom: '32px', backgroundColor: '#F8FAFC' },
    },
    {
      id: generateDefaultId('sec_cards'),
      layout: '1-col',
      containerWidth: 'boxed',
      columns: [{ id: generateDefaultId('col'), widthPercent: 100, elements: [createDefaultWidget('cards_grid')] }],
      style: { paddingTop: '32px', paddingBottom: '32px', backgroundColor: '#FFFFFF' },
    },
  ];
}
