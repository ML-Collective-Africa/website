import type { Metadata } from 'next';
import { SharePhotoForm } from '@/components/SharePhotoForm';

export const metadata: Metadata = { title: 'Share a photo' };

export default function SharePhotoPage() {
  return <SharePhotoForm />;
}
