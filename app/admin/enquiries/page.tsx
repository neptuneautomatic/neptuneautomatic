import { redirect } from 'next/navigation';

export default function AdminEnquiriesPage() {
  redirect('/admin/submissions?type=product-enquiry');
}
