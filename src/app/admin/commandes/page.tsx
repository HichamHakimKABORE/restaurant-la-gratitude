import { redirect } from 'next/navigation';

export default function AdminCommandesRedirectPage() {
  redirect('/admin/menu-du-jour');
}
