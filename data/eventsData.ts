export interface EventProductShowcase {
  name: string;
  categorySlug: string;
  categoryName: string;
  image: string;
  description: string;
}

export interface EventDetail {
  id: string;
  slug: string;
  year: string;
  date: string;
  isoDate: string;
  title: string;
  shortName: string;
  edition: string;
  type: 'upcoming' | 'past';
  statusLabel: string;
  category: string;
  location: string;
  venueName: string;
  city: string;
  state: string;
  country: string;
  booth: string;
  image: string;
  description: string;
  overviewHtml?: string;
  achievements: string[];
  ctaText?: string;
  expectedAttendees?: string;
  productsShowcase: EventProductShowcase[];
  recapHighlights?: string[];
  boothPerks?: string[];
  galleryImages?: string[];
}

export const ALL_EVENTS: EventDetail[] = [
  // Sorted strictly from latest / greatest date to oldest / smallest date
  {
    id: 'elecrama-2027',
    slug: 'elecrama-2027',
    year: '2027',
    date: 'February 13–17, 2027',
    isoDate: '2027-02-13',
    title: 'ELECRAMA 2027 — World’s Largest Electrical & Automation T&D Expo',
    shortName: 'ELECRAMA 2027',
    edition: '17th Edition • 350,000+ Global Visitors & Decision Makers',
    type: 'upcoming',
    statusLabel: 'Upcoming Global Automation Showcase',
    category: 'Industrial Automation & Energy',
    location: 'India Expo Centre & Mart, Greater Noida, Delhi NCR',
    venueName: 'India Expo Centre & Mart',
    city: 'Greater Noida',
    state: 'Uttar Pradesh',
    country: 'India',
    booth: 'Hall 4 • Stall A-16',
    image: '/assets/images/events-elecrama-2027-featured.png',
    description:
      'Showcasing next-generation Brushless DC (BLDC) barrier kinematics, high-throughput smart parking guidance, FASTag RFID electronic toll gates, and IoT smart grid integrations with global partner FAAC Italy.',
    overviewHtml: `
      <p>Organized by IEEMA, ELECRAMA is the pinnacle global showcase for electrical transmission, industrial automation, and smart infrastructure. In 2027, Neptune Automatic expands its presence with a dedicated 120-sqm pavilion spotlighting intelligent access electrification, ultra-efficient 24V brushless drive units, and AI-enabled ticketless parking infrastructure.</p>
      <p>Engineers, architects, and industrial procurement managers will witness live continuous endurance runs, micro-second optical vehicle classification, and cloud telemetry management across high-frequency toll plazas and smart commercial complexes.</p>
    `,
    achievements: [
      'Live continuous cycle endurance demonstration of Power Fusion XD barrier with brushless drive',
      'Demonstration of FASTag Multi-Lane Free Flow (MLFF) automated vehicle clearance',
      'Unified cloud parking revenue and ultrasonic bay guidance dashboard',
      'Executive keynote on "Smart Perimeter Electrification & Decarbonization in Indian Megacities"',
    ],
    expectedAttendees: '350,000+ Global Attendees from 75+ Nations',
    ctaText: 'Schedule Stall Meeting at ELECRAMA',
    boothPerks: [
      'Reserved VIP meeting room session with Founder and Technical Directors',
      'Live demonstration of IoT telemetry board with automated health diagnostics',
      'Customized BOQ and tender technical compliance consultation',
      'Special expo pricing for annual maintenance contracts (AMC) and fleet spares',
    ],
    productsShowcase: [
      {
        name: 'Automatic Boom Barriers (BLDC & Hydraulic)',
        categorySlug: 'automatic-boom-barrier',
        categoryName: 'Automatic Boom Barriers',
        image: '/assets/images/slide1-boom-barriers.webp',
        description: 'High-speed 0.8s boom barriers engineered for 100% duty cycle commercial tolling and corporate ingress.',
      },
      {
        name: 'Smart Parking Management Solutions',
        categorySlug: 'parking-management-solutions',
        categoryName: 'Parking Management Systems',
        image: '/assets/images/slide4-parking-management.webp',
        description: 'Ticketless FASTag RFID tolling, deep-learning ANPR cameras, and automated cashless payment kiosks.',
      },
      {
        name: 'Ultrasonic Parking Guidance Solutions',
        categorySlug: 'parking-guidance-solutions',
        categoryName: 'Parking Guidance Solutions',
        image: '/assets/images/slide4-parking-management.webp',
        description: 'Multi-level parking slot occupancy sensors with dynamic wayfinding LED displays that reduce search times by 45%.',
      },
      {
        name: 'Swing & Sliding Gate Automation Systems',
        categorySlug: 'gate-motors',
        categoryName: 'Gate Motors',
        image: '/assets/images/slide7-gate-automation.jpg',
        description: 'Industrial electromechanical and hydraulic gate operators engineered for gates weighing up to 2,000 kg.',
      },
    ],
  },
  {
    id: 'ifsec-2026',
    slug: 'ifsec-2026',
    year: '2026',
    date: 'December 3–5, 2026',
    isoDate: '2026-12-03',
    title: 'IFSEC India 2026 — Homeland Security & Perimeter Protection Expo',
    shortName: 'IFSEC 2026',
    edition: '18th Annual Security & Counter-Terror Gathering',
    type: 'upcoming',
    statusLabel: 'Upcoming Flagship Defense Expo',
    category: 'Homeland Security & Defense',
    location: 'Bharat Mandapam (ITPO), Pragati Maidan, New Delhi',
    venueName: 'Bharat Mandapam (ITPO Convention Complex)',
    city: 'New Delhi',
    state: 'Delhi NCR',
    country: 'India',
    booth: 'Hall 4 • Stall G01',
    image: '/assets/images/ifsec-2026-gallery-7.jpg',
    galleryImages: [
      '/assets/images/ifsec-2026-gallery-1.jpg',
      '/assets/images/ifsec-2026-gallery-2.jpg',
      '/assets/images/ifsec-2026-gallery-3.jpg',
      '/assets/images/ifsec-2026-gallery-4.jpg',
      '/assets/images/ifsec-2026-gallery-5.jpg',
      '/assets/images/ifsec-2026-gallery-6.jpg',
      '/assets/images/ifsec-2026-gallery-7.jpg',
      '/assets/images/ifsec-2026-gallery-8.jpg',
      '/assets/images/ifsec-2026-gallery-9.jpg',
    ],
    description:
      'Presenting India’s premier crash-tested hostile vehicle mitigation (HVM) defense line: deep-mount hydraulic road blockers, mobile anti-terror drop arms, and optical pedestrian speed gates certified to ASTM F2656 M50 and PAS 68 standards.',
    overviewHtml: `
      <p>IFSEC India is South Asia’s largest security exhibition, convening intelligence officials, defense attachés, CISF perimeter commanders, EPC infrastructure contractors, and leading system integrators. At the 2026 edition in Bharat Mandapam, Neptune Automatic showcases complete turnkey physical perimeter security engineered under Make-in-India guidelines.</p>
      <p>Visitors to Hall 4, Stall G01 will experience live kinetic drop-arm interceptor deployments, high-cycle hydraulic bollards capable of stopping 7.5-tonne hostile vehicles, and optical pedestrian flap barriers equipped with 24-zone infrared anti-tailgating curtains.</p>
    `,
    achievements: [
      'Live dynamic drop-arm hydraulic interceptor deployment with 1.0s Emergency Fast Operation (EFO)',
      'High-throughput optical speed gates featuring multi-beam anti-tailgating curtains',
      'Architectural 316L stainless steel retractable crash bollards (ASTM M50 / K12 equivalent)',
      'Direct technical briefing for CPWD, CISF, state police, and paramilitary infrastructure consultants',
    ],
    expectedAttendees: '25,000+ Homeland Security & Corporate Safety Professionals',
    ctaText: 'Register for VIP Booth Pass',
    boothPerks: [
      'Guaranteed 1-on-1 consultation with Chief Perimeter Security Engineer',
      'Priority access to physical crash test certification dossiers (ARAI & Horiba Mira)',
      'Complimentary CAD drawing sets and civil foundation layout consultation',
      'Exclusive preview of 2027 brushless BLDC crash barrier line',
    ],
    productsShowcase: [
      {
        name: 'High Security Automatic Bollards',
        categorySlug: 'premium-high-security-bollards',
        categoryName: 'Automatic Bollards',
        image: '/assets/images/slide3-bollards.webp',
        description: 'PAS 68 and ASTM F2656 crash-rated retractable hydraulic bollards for embassies, data centers, and VIP facilities.',
      },
      {
        name: 'Crash Rated Drop Arm Barrier (NCRB Series)',
        categorySlug: 'crash-rated-barrier',
        categoryName: 'Crash Rated Barriers',
        image: '/assets/images/slide5-road-blocker.webp',
        description: 'Independently crash-tested anti-terror vehicle barriers with dual hydraulic power packs and emergency accumulator circuits.',
      },
      {
        name: 'High-Speed Pedestrian Speed Gates',
        categorySlug: 'pedestrian-entrance-control',
        categoryName: 'Pedestrian Gates',
        image: '/assets/images/slide2-turnstiles.webp',
        description: 'Brushed SUS304 optical speed gates with contactless biometric facial recognition and anti-pinch infrared curtains.',
      },
      {
        name: 'Industrial Road Blockers & Spike Interceptors',
        categorySlug: 'vehicular-access-control',
        categoryName: 'Vehicular Access Control',
        image: '/assets/images/slide5-road-blocker.webp',
        description: 'Shallow-mount heavy-duty rising road blockers designed for instant vehicle neutralization upon unauthorized approach.',
      },
    ],
  },
  // Past Events
  {
    id: 'fsie-2026',
    slug: 'fsie-2026',
    year: '2026',
    date: 'September 3–5, 2026',
    isoDate: '2026-09-03',
    title: 'Fire & Security India Expo (FSIE) 2026 — Critical Infrastructure Forum',
    shortName: 'FSIE 2026',
    edition: 'India’s Premier Fire, Life Safety & Homeland Security Summit',
    type: 'past',
    statusLabel: 'Successfully Concluded',
    category: 'Homeland Security & Fire Safety',
    location: 'Jio World Convention Centre, BKC, Mumbai, Maharashtra',
    venueName: 'Jio World Convention Centre, Bandra Kurla Complex',
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    booth: 'Hall 1 • Stall F-12',
    image: '/assets/images/events-fsie-2026-1080.jpg',
    galleryImages: [
      '/assets/images/fsie-2026-featured.jpg',
      '/assets/images/fsie-2026-gallery-1.jpg',
      '/assets/images/fsie-2026-gallery-2.jpg',
    ],
    description:
      'Presented Neptune Automatic’s latest innovations in Security, Safety & Access Control Solutions: crash-rated shallow mount bollards, rising road blockers, and optical pedestrian speed gates certified to international benchmarks.',
    overviewHtml: `
      <p>Organized by FSAI, FSIE 2026 was India’s foremost multi-dimensional exhibition for fire safety, disaster management, and electronic perimeter surveillance. At the Jio World Convention Centre, Neptune Automatic convened industry leaders, defense chiefs, and EPC infrastructure consultants to experience live crash demonstrations and contactless access innovations.</p>
      <p>Visitors experienced live-action kinetic drop-arm interceptors, high-speed optical turnstiles with fire alarm integration, and anti-ram hydraulic bollards engineered to secure high-threat commercial and government campuses.</p>
    `,
    achievements: [
      'Live demonstration of ASTM M50 vehicle impact arrest mechanisms with emergency fast operation (EFO)',
      'High-throughput optical pedestrian speed gates integrated with emergency fire alarm auto-breakaway',
      'Patented shallow-mount foundation technology eliminating deep excavation in high-water-table urban zones',
      'Direct technical briefings for architects, metro transit authorities, and industrial facility directors',
    ],
    expectedAttendees: '20,000+ Trade & Security Professionals',
    ctaText: 'Request FSIE 2026 Case Study & Specs',
    recapHighlights: [
      'Live-action kinetic drop-arm interceptor and ASTM M50 impact arrest demonstrations',
      'High-speed emergency breakaway turnstile integration with fire alarm systems',
      'Patented 400mm shallow-mount bollard foundation demonstrations for urban infrastructure',
      'Over 1,100+ security directors, defense delegates, and EPC consultants engaged at Hall 1, Stall F-12',
    ],
    productsShowcase: [
      {
        name: 'High Security Automatic Bollards (Shallow Mount)',
        categorySlug: 'premium-high-security-bollards',
        categoryName: 'Automatic Bollards',
        image: '/assets/images/slide3-bollards.webp',
        description: 'Shallow-depth foundation bollards designed specifically for metro stations, bridges, and city centres.',
      },
      {
        name: 'Crash Rated Drop Arm Barrier',
        categorySlug: 'crash-rated-barrier',
        categoryName: 'Crash Rated Barrier',
        image: '/assets/images/products/crash-barrier.png.webp',
        description: 'Independently crash-tested anti-terror vehicle barriers with dual hydraulic power packs.',
      },
      {
        name: 'Pedestrian Speed Gates with Fire Alarm Interlock',
        categorySlug: 'pedestrian-entrance-control',
        categoryName: 'Pedestrian Gates',
        image: '/assets/images/slide2-turnstiles.webp',
        description: 'Fail-safe automatic arm drop and barrier retraction upon fire alarm system activation.',
      },
    ],
  },
  {
    id: 'fsie-2025',
    slug: 'fsie-2025',
    year: '2025',
    date: 'September 2025',
    isoDate: '2025-09-01',
    title: 'Fire & Security India Expo (FSIE) 2025 — Critical Infrastructure Forum',
    shortName: 'FSIE 2025',
    edition: 'India’s Premier Fire, Life Safety & Homeland Security Summit',
    type: 'past',
    statusLabel: 'Successfully Concluded',
    category: 'Homeland Security & Fire Safety',
    location: 'Jio World Convention Centre, BKC, Mumbai, Maharashtra',
    venueName: 'Jio World Convention Centre, Bandra Kurla Complex',
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    booth: 'Booth No. E-5',
    image: '/assets/images/events-fsie-2025-1080.jpg',
    galleryImages: [
      '/assets/images/fsie-2025-featured.jpg',
      '/assets/images/fsie-2025-gallery-1.jpg',
    ],
    description:
      'Presented the comprehensive hostile vehicle mitigation (HVM) series, focusing on shallow-mount bollards and fast road blockers for high-water-table urban zones like Mumbai and coastal ports.',
    overviewHtml: `
      <p>At FSIE 2025 in Mumbai, Neptune Automatic addressed the critical challenge of perimeter hardening in coastal, high-water-table, and dense urban environments. The event brought together senior security directors from BFSI headquarters, Mumbai port terminals, data centers, and leading real estate conglomerates.</p>
      <p>Neptune’s engineering booth showcased our patented 400mm shallow-mount bollard foundation technology, which completely eliminates deep excavation and utility redirection while delivering certified ASTM M50 vehicle impact arrest.</p>
    `,
    achievements: [
      'Unveiled ultra-shallow 400mm mount depth crash bollard system engineered for urban flyovers and basements',
      'Over 950+ security directors and fire safety chiefs participated in interactive live demonstrations',
      'Honored with the "Excellence in Access Automation & HVM Engineering" Award by FSAI jury',
      'Signed 18 turnkey implementation agreements across BFSI and airport client sites in Western India',
    ],
    expectedAttendees: '18,000+ Trade Visitors',
    ctaText: 'Request FSIE Case Study & Whitepaper',
    recapHighlights: [
      'Live simulation of shallow-mount bollard impact resistance under coastal humidity',
      'Interactive panel on "Integrating Physical Turnstiles with Fire Evacuation Override Systems"',
      'Demonstrated high-speed emergency fail-safe barrier lowering within 0.5 seconds of fire alarm trigger',
    ],
    productsShowcase: [
      {
        name: 'High Security Automatic Bollards (Shallow Mount)',
        categorySlug: 'premium-high-security-bollards',
        categoryName: 'Automatic Bollards',
        image: '/assets/images/slide3-bollards.webp',
        description: 'Shallow-depth foundation bollards designed specifically for metro stations, bridges, and city centres.',
      },
      {
        name: 'Pedestrian Speed Gates with Fire Alarm Interlock',
        categorySlug: 'pedestrian-entrance-control',
        categoryName: 'Pedestrian Gates',
        image: '/assets/images/slide2-turnstiles.webp',
        description: 'Fail-safe automatic arm drop and barrier retraction upon fire alarm system activation.',
      },
      {
        name: 'Safety Devices & Photocell Infrared Curtains',
        categorySlug: 'safety-devices',
        categoryName: 'Safety Devices',
        image: '/assets/images/slide7-gate-automation.jpg',
        description: 'IP66 weather-sealed optical photocells ensuring zero vehicle or pedestrian strikes across automated gates.',
      },
    ],
  },
  {
    id: 'elecrama-2025',
    slug: 'elecrama-2025',
    year: '2025',
    date: 'February 22–26, 2025',
    isoDate: '2025-02-22',
    title: 'Elecrama 2025 — 16th Global Electrical & Industrial Automation Gathering',
    shortName: 'Elecrama 2025',
    edition: '16th Edition • 300,000+ Global Visitors',
    type: 'past',
    statusLabel: 'Successfully Concluded',
    category: 'International Trade Expo',
    location: 'India Expo Mart, Greater Noida, Delhi NCR',
    venueName: 'India Expo Centre & Mart',
    city: 'Greater Noida',
    state: 'Uttar Pradesh',
    country: 'India',
    booth: 'Hall 3 • Stall C-10',
    image: '/assets/images/events-elecrama-2025-1080.jpg',
    galleryImages: [
      '/assets/images/elecrama-2025-featured.jpg',
    ],
    description:
      'Live kinetic demonstration of Brushless DC (BLDC) barrier gates and high-cycle hydraulic bollards. Neptune unveiled its expanded "Make in India" defense perimeter portfolio in partnership with FAAC Italy.',
    overviewHtml: `
      <p>Elecrama 2025 marked a historic landmark for Neptune Automatic with the launch of our expanded Make-in-India automated barrier lines. The stall featured continuous operational runs, automated smart parking telemetry, and high-holding-force electromagnetic gate locks.</p>
      <p>Over 1,200 EPC contractors, NHAI infrastructure consultants, and municipal engineers engaged directly with our technical team to specify Neptune access automation hardware for national highway toll plazas and commercial tech hubs.</p>
    `,
    achievements: [
      'Live 10,000-cycle continuous endurance run of Power Fusion XD boom barrier without thermal cut-off',
      'Direct technical meetings with 1,200+ EPC infrastructure contractors and architects',
      'Executive keynote on "Smart Energy & Access Automation" delivered by Founder Mr. Deepak Kapoor',
      'Launch of PowernPark AI parking cloud software ecosystem for commercial real estate',
    ],
    expectedAttendees: '300,000+ International Trade Visitors',
    ctaText: 'Request Elecrama Technical Presentation',
    recapHighlights: [
      'Record booth footfall with over 3,500 qualified engineering inquiries logged',
      'Formalized distribution and technical partnership expansions across 12 Indian states',
      'Live demonstration of ANPR cameras capturing license plates at speeds up to 40 km/h with 99.4% accuracy',
    ],
    productsShowcase: [
      {
        name: 'Power Fusion XD Automatic Boom Barrier',
        categorySlug: 'automatic-boom-barrier',
        categoryName: 'Automatic Boom Barriers',
        image: '/assets/images/slide1-boom-barriers.webp',
        description: 'Heavy-duty 24VDC brushless motor barrier supporting boom arms up to 8m for industrial facilities.',
      },
      {
        name: 'Crash Rated Hydraulic Bollards',
        categorySlug: 'premium-high-security-bollards',
        categoryName: 'Automatic Bollards',
        image: '/assets/images/slide3-bollards.webp',
        description: 'Certified K4/M30 crash bollards built to stop 7.2-tonne vehicles with sub-second emergency response.',
      },
      {
        name: 'Long-Range UHF RFID Readers',
        categorySlug: 'uhf-reader-rfid-long-range',
        categoryName: 'UHF RFID Readers',
        image: '/assets/images/slide4-parking-management.webp',
        description: 'High-frequency vehicle identification readers offering 12-meter detection ranges for hands-free gate opening.',
      },
    ],
  },
];

export function isEventOver(evt: EventDetail, now: Date = new Date()): boolean {
  if (evt.type === 'past') return true;
  if (!evt.isoDate) return false;

  const isoParts = evt.isoDate.split('-').map(Number);
  if (isoParts.length !== 3 || isoParts.some(isNaN)) return false;

  const [year, month] = isoParts;
  let endDay = isoParts[2];

  const rangeMatch = evt.date.match(/\d{1,2}\s*[–-]\s*(\d{1,2})/);
  if (rangeMatch) {
    endDay = Number(rangeMatch[1]);
  }

  const endOfEvent = new Date(year, month - 1, endDay, 23, 59, 59, 999);
  return now.getTime() > endOfEvent.getTime();
}

export function getEventBySlug(slug: string): EventDetail | undefined {
  return ALL_EVENTS.find((e) => e.slug === slug || e.id === slug);
}

export function getAllEventSlugs(): string[] {
  return ALL_EVENTS.map((e) => e.slug);
}

export function getUpcomingEvents(): EventDetail[] {
  return ALL_EVENTS.filter((e) => !isEventOver(e));
}

export function getPastEvents(): EventDetail[] {
  return ALL_EVENTS.filter((e) => isEventOver(e));
}
