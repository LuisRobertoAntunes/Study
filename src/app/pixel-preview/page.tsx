import { redirect } from 'next/navigation';
import DashboardPage from '../dashboard/page';

export default function PixelPreviewPage() {
  if (process.env.NODE_ENV !== 'development') redirect('/dashboard');
  return <DashboardPage />;
}
