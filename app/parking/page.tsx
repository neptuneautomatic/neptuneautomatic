import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getParentCategoryBySlug } from '@/data/productsData';
import ParentCategoryDetailView from '@/components/products/ParentCategoryDetailView';
import JsonLdHead from '@/components/seo/JsonLdHead';
import {
  buildParentDivisionJsonLd,
  buildProductBreadcrumbJsonLd,
} from '@/lib/seo/productSchemaHelper';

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

export default function ParkingPage() {
  const parentCategory = getParentCategoryBySlug('parking-management-systems');
  if (!parentCategory) notFound();
  const divisionSchema = buildParentDivisionJsonLd(parentCategory, '/parking/');
  const breadcrumbSchema = buildProductBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Products', url: '/products/' },
    { name: parentCategory.name },
  ]);
  return (
    <>
      <JsonLdHead schema={divisionSchema} />
      <JsonLdHead schema={breadcrumbSchema} />
      <ParentCategoryDetailView parentCategory={parentCategory} />
    </>
  );
}
