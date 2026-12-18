import type { Metadata } from 'next';
import HeroSlider from '@/components/home/HeroSlider';
import ClientsMarquee from '@/components/home/ClientsMarquee';
import ProductMatrix from '@/components/home/ProductMatrix';
import PowernPark from '@/components/home/PowernPark';
import WhyChooseUs from '@/components/home/WhyChooseUs';
import Testimonials from '@/components/home/Testimonials';
import FaqSection from '@/components/home/FaqSection';
import CtaBanner from '@/components/home/CtaBanner';
import JsonLdHead from '@/components/seo/JsonLdHead';
import {
  generateOrganizationSchema,
  generateBreadcrumbSchema,
  generateFAQPageSchema,
  generateWebSiteSchema,
} from '@/lib/seo/schemaGenerator';
import { getDbClients } from '@/lib/clients/getDbClients';
import { getCmsPageOverride } from '@/lib/cms/pageOverride';
import CmsOverrideRenderer from '@/components/cms/CmsOverrideRenderer';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: "Neptune Automatic — India's Premier Access Automation & Smart Parking Solutions",
  description:
    "Neptune Automatic Pvt. Ltd. manufactures automatic boom barriers, PAS 68 / ASTM F2656 crash-rated bollards, hostile vehicle mitigation systems, pedestrian speed gates, and FASTag smart parking management solutions.",
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "Neptune Automatic — Access Automation & Smart Parking Solutions",
    description:
      "Discover India's premier manufacturer of automatic boom barriers, high-security bollards, gate motors, and smart parking management solutions.",
    url: '/',
    type: 'website',
  },
};

export default async function HomePage({ searchParams }: { searchParams?: { preview?: string } }) {
  const cmsOverride = await getCmsPageOverride('home', searchParams?.preview === 'true');
  if (cmsOverride) {
    return (
      <>
        <JsonLdHead schema={generateWebSiteSchema()} />
        <JsonLdHead schema={generateOrganizationSchema()} />
        <CmsOverrideRenderer page={cmsOverride} />
      </>
    );
  }
  const clients = await getDbClients();
  // 1. Google Official WebSite + Organization Schema
  const webSiteSchema = generateWebSiteSchema();
  const organizationSchema = generateOrganizationSchema({
    description: 'India’s premier manufacturer of automatic boom barriers, crash-rated bollards, tyre killers, and turnkey smart parking management systems.',
  });

  // 2. Google Official Breadcrumb Schema
  const breadcrumbSchema = generateBreadcrumbSchema({
    breadcrumbs: [
      { name: 'Home', url: '/' },
    ],
  });

  // 3. Google Official FAQPage Schema
  const faqs = [
    {
      question: 'What is the maximum boom arm length and opening speed of Neptune Automatic Boom Barriers?',
      answer: 'Neptune Automatic boom barriers accommodate arm lengths ranging from 2.5 meters to 8 meters. Our high-throughput brushless DC models achieve opening speeds of 0.9 to 1.5 seconds with 100% continuous duty cycle ratings.',
    },
    {
      question: 'Are Neptune Automatic hydraulic bollards crash-tested and certified against hostile vehicles?',
      answer: 'Yes. Neptune high-security automatic bollards and shallow-mount road blockers are engineered and internationally tested according to ASTM F2656, PAS 68, and IWA 14-1 crash standards, certified to arrest 7.5-ton hostile vehicles.',
    },
    {
      question: 'How does Neptune’s Smart Parking Management System (PMS) integrate with FASTag and UPI payments?',
      answer: 'Neptune Smart PMS comes equipped with NPCI-certified dedicated FASTag overhead RFID readers and optical lane cameras at entry and exit, supporting automated deductions, UPI QR codes, and ticketless ANPR recognition.',
    },
    {
      question: 'Can Neptune systems integrate with our existing building Access Control, ERP, and HRMS software?',
      answer: 'Yes. All Neptune automation control boards support open-architecture REST APIs, Wiegand 26/34, RS-485, BACnet, and TCP/IP for seamless synchronization with building management and enterprise ERP systems.',
    },
  ];

  const faqSchema = generateFAQPageSchema(faqs);

  return (
    <>
      <JsonLdHead schema={webSiteSchema} />
      <JsonLdHead schema={organizationSchema} />
      <JsonLdHead schema={breadcrumbSchema} />
      <JsonLdHead schema={faqSchema} />

      <HeroSlider />
      <ClientsMarquee clients={clients} />
      <ProductMatrix />
      <PowernPark />
      <WhyChooseUs />
      <Testimonials />
      <FaqSection />
      <CtaBanner />
    </>
  );
}
