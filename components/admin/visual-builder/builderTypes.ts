export type WidgetType =
  | 'heading'
  | 'text'
  | 'button'
  | 'image'
  | 'hero'
  | 'feature_card'
  | 'cards_grid'
  | 'form'
  | 'faq'
  | 'video'
  | 'divider'
  | 'spacer'
  | 'html';

export interface ElementStyle {
  // Typography
  fontSize?: string;
  fontWeight?: string;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  textColor?: string;
  lineHeight?: string;
  letterSpacing?: string;

  // Background
  backgroundColor?: string;
  backgroundGradient?: string;
  backgroundImage?: string;
  backgroundOpacity?: number;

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

  // Dimensions
  maxWidth?: string;
  minHeight?: string;

  // Custom CSS & Class
  customCss?: string;
  cssClass?: string;
}

export interface PageElement {
  id: string;
  type: WidgetType;
  title?: string;
  content: Record<string, any>;
  style: ElementStyle;
  customCss?: string;
  cssClass?: string;
  isVisible?: boolean;
}

export interface PageColumn {
  id: string;
  widthPercent: number; // e.g. 100, 50, 33.33, 25, 66.66
  elements: PageElement[];
  style?: ElementStyle;
}

export interface PageSection {
  id: string;
  layout: '1-col' | '2-col' | '3-col' | '4-col' | '1-2-col' | '2-1-col';
  containerWidth: 'boxed' | 'full';
  columns: PageColumn[];
  style: ElementStyle;
  customCss?: string;
  cssClass?: string;
  title?: string;
}

export interface BuilderPageData {
  id: string;
  title: string;
  slug: string;
  template: string;
  status: string;
  sections: PageSection[];
  customCss: string;
  customJs: string;
}

export function generateDefaultId(prefix = 'elem'): string {
  return `${prefix}_${Math.random().toString(36).substring(2, 9)}`;
}

export function createDefaultWidget(type: WidgetType): PageElement {
  const id = generateDefaultId(type);

  switch (type) {
    case 'heading':
      return {
        id,
        type: 'heading',
        title: 'Section Heading',
        content: {
          text: 'Engineered for High-Throughput Perimeter Automation',
          tag: 'h2',
        },
        style: {
          fontSize: '2rem',
          fontWeight: '800',
          textAlign: 'left',
          textColor: '#0A1128',
          lineHeight: '1.25',
          marginTop: '0px',
          marginBottom: '1rem',
        },
      };

    case 'text':
      return {
        id,
        type: 'text',
        title: 'Paragraph Text',
        content: {
          html: 'Neptune Automatic designs and manufactures world-class automated boom barriers, crash-rated perimeter bollards, and intelligent parking management systems tailored for harsh Indian operating conditions.',
        },
        style: {
          fontSize: '1rem',
          fontWeight: '400',
          textAlign: 'left',
          textColor: '#475569',
          lineHeight: '1.7',
          marginTop: '0px',
          marginBottom: '1.5rem',
        },
      };

    case 'button':
      return {
        id,
        type: 'button',
        title: 'Action Button',
        content: {
          label: 'Request Technical Quotation',
          url: '/contact',
          target: '_self',
          variant: 'primary', // primary, accent, outline, dark
        },
        style: {
          backgroundColor: '#01358B',
          textColor: '#FFFFFF',
          fontSize: '0.95rem',
          fontWeight: '700',
          paddingTop: '12px',
          paddingBottom: '12px',
          paddingLeft: '24px',
          paddingRight: '24px',
          borderRadius: '6px',
          textAlign: 'left',
          boxShadow: '0 4px 14px rgba(1, 53, 139, 0.25)',
        },
      };

    case 'image':
      return {
        id,
        type: 'image',
        title: 'Image Banner',
        content: {
          url: '/assets/images/boom-barrier.png',
          alt: 'Neptune Automatic Security System',
          caption: '',
          linkUrl: '',
        },
        style: {
          borderRadius: '12px',
          boxShadow: '0 10px 25px rgba(0,0,0,0.08)',
          maxWidth: '100%',
        },
      };

    case 'hero':
      return {
        id,
        type: 'hero',
        title: 'Hero Banner',
        content: {
          badge: 'MAKE IN INDIA &bull; SINCE 2005',
          heading: 'Intelligent Access Automation & Smart Parking Systems',
          subheading: 'Turnkey perimeter security, automatic boom barriers, crash-rated bollards, and FASTag parking automation trusted by India’s critical infrastructure.',
          primaryBtnText: 'Explore Product Catalog',
          primaryBtnUrl: '/products/access-automation',
          secondaryBtnText: 'Contact Engineering Team',
          secondaryBtnUrl: '/contact',
          backgroundImage: 'https://images.unsplash.com/photo-1590674899484-d5640e854abe?auto=format&fit=crop&w=1600&q=80',
          overlayOpacity: 0.75,
        },
        style: {
          minHeight: '480px',
          paddingTop: '64px',
          paddingBottom: '64px',
          paddingLeft: '32px',
          paddingRight: '32px',
          textColor: '#FFFFFF',
          textAlign: 'center',
          borderRadius: '16px',
        },
      };

    case 'feature_card':
      return {
        id,
        type: 'feature_card',
        title: 'Feature Card',
        content: {
          icon: '🛡️',
          badge: 'Heavy-Duty',
          title: 'Crash-Rated Security Bollards',
          description: 'M30 / K4 and K12 crash-tested bollards designed to neutralize high-velocity vehicular intrusion at critical defense and airport facilities.',
          linkText: 'View Technical Specs →',
          linkUrl: '/products/crash-rated-barrier',
        },
        style: {
          backgroundColor: '#FFFFFF',
          paddingTop: '28px',
          paddingBottom: '28px',
          paddingLeft: '24px',
          paddingRight: '24px',
          borderRadius: '12px',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: '#E2E8F0',
          boxShadow: '0 4px 20px rgba(0,0,0,0.04)',
        },
      };

    case 'cards_grid':
      return {
        id,
        type: 'cards_grid',
        title: '3-Column Cards Grid',
        content: {
          cards: [
            {
              icon: '🚧',
              title: 'Boom Barriers',
              description: '100% duty cycle, high-speed brushless DC motor barrier gates with opening speed down to 0.8 seconds.',
              link: '/products/automatic-boom-barrier',
            },
            {
              icon: '🅿️',
              title: 'Smart Parking Systems',
              description: 'End-to-end automated ticketing, ANPR number plate recognition, and FASTag RFID cash-less tolling.',
              link: '/products/parking-management-systems',
            },
            {
              icon: '🛑',
              title: 'Hydraulic Road Blockers',
              description: 'Heavy vehicular security barriers engineered to withstand 50-tonne impact loads without failure.',
              link: '/products/hydraulic-road-blocker',
            },
          ],
        },
        style: {
          marginTop: '1.5rem',
          marginBottom: '1.5rem',
        },
      };

    case 'form':
      return {
        id,
        type: 'form',
        title: 'Interactive Lead & RFQ Form',
        content: {
          formSlug: 'product-enquiry',
          heading: 'Request Official Commercial Quotation',
          subheading: 'Our application engineering specialists will analyze your site drawings and provide a turnkey technical proposal within 24 hours.',
          buttonText: 'Submit Quotation Request',
          successMessage: 'Thank you! Your quotation request has been routed to our systems engineering team.',
        },
        style: {
          backgroundColor: '#FFFFFF',
          paddingTop: '32px',
          paddingBottom: '32px',
          paddingLeft: '28px',
          paddingRight: '28px',
          borderRadius: '12px',
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: '#E2E8F0',
          boxShadow: '0 10px 30px rgba(0,0,0,0.06)',
        },
      };

    case 'faq':
      return {
        id,
        type: 'faq',
        title: 'FAQ Accordion',
        content: {
          items: [
            {
              q: 'What warranty and AMC support is provided with Neptune barriers?',
              a: 'All Neptune Automatic systems come with a standard 12 to 24-month manufacturer warranty covering motors, controllers, and gearboxes, backed by pan-India 24/7 service response teams.',
            },
            {
              q: 'Are your barriers compatible with third-party access control & FASTag readers?',
              a: 'Yes. Neptune control panels natively support standard Wiegand 26/34, RS485, TCP/IP, and dry-contact relay signals, integrating seamlessly with any RFID, UHF, biometric, or FASTag reader.',
            },
            {
              q: 'Can the systems operate during power failures?',
              a: 'All our electromechanical and hydraulic automation models include integrated emergency manual crank mechanisms and optional uninterruptible 24V battery backup modules.',
            },
          ],
        },
        style: {
          marginTop: '1.5rem',
          marginBottom: '1.5rem',
        },
      };

    case 'video':
      return {
        id,
        type: 'video',
        title: 'Video Embed',
        content: {
          videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
          title: 'Neptune Automatic Deployment Demonstration',
        },
        style: {
          borderRadius: '12px',
          boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
          marginTop: '1rem',
          marginBottom: '1rem',
        },
      };

    case 'divider':
      return {
        id,
        type: 'divider',
        title: 'Divider Line',
        content: {},
        style: {
          borderWidth: '1px',
          borderStyle: 'solid',
          borderColor: '#E2E8F0',
          marginTop: '2rem',
          marginBottom: '2rem',
        },
      };

    case 'spacer':
      return {
        id,
        type: 'spacer',
        title: 'Spacer Gap',
        content: {},
        style: {
          minHeight: '40px',
        },
      };

    case 'html':
      return {
        id,
        type: 'html',
        title: 'Custom HTML / Embed Block',
        content: {
          code: `<div style="padding: 20px; background: #0A1128; color: #fff; border-radius: 8px; text-align: center;">
  <h3 style="margin: 0 0 8px 0; color: #56ACDD;">Live Custom HTML Block</h3>
  <p style="margin: 0; font-size: 14px; color: #cbd5e1;">You can insert any custom HTML, SVG, iframes, or scripts directly here.</p>
</div>`,
        },
        style: {
          marginTop: '1rem',
          marginBottom: '1rem',
        },
      };

    default:
      return {
        id,
        type,
        content: {},
        style: {},
      };
  }
}

export function createDefaultSection(layout: PageSection['layout'] = '1-col'): PageSection {
  const sectionId = generateDefaultId('sec');

  let columns: PageColumn[] = [];

  switch (layout) {
    case '1-col':
      columns = [
        {
          id: generateDefaultId('col'),
          widthPercent: 100,
          elements: [createDefaultWidget('heading'), createDefaultWidget('text')],
        },
      ];
      break;

    case '2-col':
      columns = [
        {
          id: generateDefaultId('col'),
          widthPercent: 50,
          elements: [createDefaultWidget('heading'), createDefaultWidget('text'), createDefaultWidget('button')],
        },
        {
          id: generateDefaultId('col'),
          widthPercent: 50,
          elements: [createDefaultWidget('image')],
        },
      ];
      break;

    case '3-col':
      columns = [
        {
          id: generateDefaultId('col'),
          widthPercent: 33.333,
          elements: [createDefaultWidget('feature_card')],
        },
        {
          id: generateDefaultId('col'),
          widthPercent: 33.333,
          elements: [createDefaultWidget('feature_card')],
        },
        {
          id: generateDefaultId('col'),
          widthPercent: 33.333,
          elements: [createDefaultWidget('feature_card')],
        },
      ];
      break;

    case '4-col':
      columns = [
        { id: generateDefaultId('col'), widthPercent: 25, elements: [createDefaultWidget('feature_card')] },
        { id: generateDefaultId('col'), widthPercent: 25, elements: [createDefaultWidget('feature_card')] },
        { id: generateDefaultId('col'), widthPercent: 25, elements: [createDefaultWidget('feature_card')] },
        { id: generateDefaultId('col'), widthPercent: 25, elements: [createDefaultWidget('feature_card')] },
      ];
      break;

    case '1-2-col':
      columns = [
        {
          id: generateDefaultId('col'),
          widthPercent: 33.333,
          elements: [createDefaultWidget('heading'), createDefaultWidget('text')],
        },
        {
          id: generateDefaultId('col'),
          widthPercent: 66.666,
          elements: [createDefaultWidget('cards_grid')],
        },
      ];
      break;

    case '2-1-col':
      columns = [
        {
          id: generateDefaultId('col'),
          widthPercent: 66.666,
          elements: [createDefaultWidget('heading'), createDefaultWidget('text')],
        },
        {
          id: generateDefaultId('col'),
          widthPercent: 33.333,
          elements: [createDefaultWidget('feature_card')],
        },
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
    },
  };
}

export function getDefaultStarterSections(): PageSection[] {
  const heroSection: PageSection = {
    id: generateDefaultId('sec_hero'),
    layout: '1-col',
    containerWidth: 'boxed',
    columns: [
      {
        id: generateDefaultId('col'),
        widthPercent: 100,
        elements: [createDefaultWidget('hero')],
      },
    ],
    style: {
      paddingTop: '24px',
      paddingBottom: '32px',
      backgroundColor: '#F8FAFC',
    },
  };

  const featureSection: PageSection = {
    id: generateDefaultId('sec_features'),
    layout: '3-col',
    containerWidth: 'boxed',
    columns: [
      {
        id: generateDefaultId('col_1'),
        widthPercent: 33.333,
        elements: [createDefaultWidget('feature_card')],
      },
      {
        id: generateDefaultId('col_2'),
        widthPercent: 33.333,
        elements: [
          {
            ...createDefaultWidget('feature_card'),
            content: {
              icon: '🅿️',
              badge: 'Smart Mobility',
              title: 'Automated FASTag Parking System',
              description: 'Zero-touch vehicle entry and exit with 99.8% ANPR license plate accuracy, automated toll deduction, and central accounting.',
              linkText: 'Explore Parking Tech →',
              linkUrl: '/products/parking-management-systems',
            },
          },
        ],
      },
      {
        id: generateDefaultId('col_3'),
        widthPercent: 33.333,
        elements: [
          {
            ...createDefaultWidget('feature_card'),
            content: {
              icon: '⚡',
              badge: 'High Speed',
              title: 'Brushless DC Boom Barriers',
              description: 'Engineered for over 10 million mean cycles between failures (MCBF) with servo-controlled deceleration and anti-smash loop detectors.',
              linkText: 'Browse 6 Models →',
              linkUrl: '/products/automatic-boom-barrier',
            },
          },
        ],
      },
    ],
    style: {
      paddingTop: '40px',
      paddingBottom: '40px',
      backgroundColor: '#FFFFFF',
    },
  };

  const formSection: PageSection = {
    id: generateDefaultId('sec_form'),
    layout: '2-col',
    containerWidth: 'boxed',
    columns: [
      {
        id: generateDefaultId('col_info'),
        widthPercent: 45,
        elements: [
          {
            ...createDefaultWidget('heading'),
            content: {
              tag: 'h2',
              text: 'Partner with India’s Foremost Perimeter Automation Specialists',
            },
            style: {
              fontSize: '2rem',
              fontWeight: '800',
              textColor: '#0A1128',
              marginBottom: '1rem',
            },
          },
          {
            ...createDefaultWidget('text'),
            content: {
              html: 'With over 20+ years of engineering leadership, Neptune Automatic has completed 5,000+ deployments across international airports, metro stations, smart cities, IT parks, and defense establishments throughout India and South Asia.',
            },
          },
          {
            ...createDefaultWidget('faq'),
          },
        ],
      },
      {
        id: generateDefaultId('col_form'),
        widthPercent: 55,
        elements: [createDefaultWidget('form')],
      },
    ],
    style: {
      paddingTop: '56px',
      paddingBottom: '56px',
      backgroundColor: '#F8FAFC',
    },
  };

  return [heroSection, featureSection, formSection];
}
