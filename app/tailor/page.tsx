import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { ROUTES } from '@/lib/constants';

// The Chrome extension opens this address, which leads to the form for guests or for signed-in users.
export default async function TailorPage() {
  const session = await getServerSession(authOptions);
  redirect(session ? `${ROUTES.dashboard}?tab=tailor` : ROUTES.home);
}
