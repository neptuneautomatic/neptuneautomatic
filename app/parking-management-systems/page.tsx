import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getParentCategoryBySlug } from '@/data/productsData';
import ParentCategoryDetailView from '@/components/products/ParentCategoryDetailView';
import JsonLdHead from '@/components/seo/JsonLdHead';
import { generateSoftwareAppSchema, generateBreadcrumbSchema } from '@/lib/seo/schemaGenerator';
import { buildParentDivisionJsonLd } from '@/lib/seo/productSchemaHelper';

const parent = getParentCategoryBySlug('parking-management-systems')!;

export const metadata: Metadata = {
  title: parent?.title,
  description: parent?.description,
  keywords: [parent?.name || '', 'Neptune Automatic', 'FASTag Parking', 'Parking Guidance', 'Parking Management'],
  openGraph: {
    title: parent?.title,
    description: parent?.description,
    images: parent ? [parent.heroImage] : [],
  },
};

export default function ParkingManagementSystemsPage() {
  const parentCategory = getParentCategoryBySlug('parking-management-systems');
  if (!parentCategory) notFound();

  // Google Official SoftwareApp Schema
  const softwareAppSchema = generateSoftwareAppSchema({
    title: 'Neptune CloudPMS — Smart Parking Software & Management Suite',
    softwareDetails: {
      appName: 'Neptune CloudPMS — Enterprise Parking Management Software',
      operatingSystem: 'Windows Server 2022, Ubuntu Linux, Web SaaS Cloud',
      applicationCategory: 'BusinessApplication',
      price: 0,
      currency: 'INR',
      ratingValue: 4.9,
      ratingCount: 48,
    },
  });

  // Google Official Breadcrumb Schema
  const breadcrumbSchema = generateBreadcrumbSchema({
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Solutions', url: '/products/' },
      { name: 'Parking Management Systems' },
    ],
  });

  const divisionSchema = buildParentDivisionJsonLd(
    parentCategory,
    '/parking-management-systems/'
  );

  return (
    <>
      <JsonLdHead schema={divisionSchema} />
      <JsonLdHead schema={softwareAppSchema} />
      <JsonLdHead schema={breadcrumbSchema} />
      <ParentCategoryDetailView parentCategory={parentCategory} />
    </>
  );
}
