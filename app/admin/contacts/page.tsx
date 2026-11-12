import { redirect } from 'next/navigation';

export default function AdminContactsPage() {
  redirect('/admin/submissions?type=contact-us');
}
