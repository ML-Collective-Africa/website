'use server';

import { getCms, getLinks } from '@/lib/cms';

export type ShareState = {
  ok: boolean;
  errors: { field: 'photo' | 'caption' | 'event' | 'name' | 'email' | 'permission' | 'form'; message: string }[];
  values?: Record<string, string>;
};

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
// The browser shrinks big photos before sending (see SharePhotoForm), and Vercel
// refuses uploads over about 4.5 MB, so anything bigger here is a mistake.
const MAX_BYTES = 4 * 1024 * 1024;

const str = (fd: FormData, k: string, max = 300) => String(fd.get(k) ?? '').trim().slice(0, max);

/* The public "Share a photo" form on the Gallery page. Photos land in admin under
   Life at MLC Africa → Gallery as Waiting for review, and only appear on the site
   once an editor approves them. */
export async function sharePhoto(_prev: ShareState, fd: FormData): Promise<ShareState> {
  // Honeypot field. People never see it, bots tend to fill it in.
  if (str(fd, 'website')) return { ok: true, errors: [] };

  const caption = str(fd, 'caption', 200);
  const describe = str(fd, 'describe', 300);
  const event = str(fd, 'event', 120);
  const name = str(fd, 'name', 120);
  const email = str(fd, 'email', 200);
  const file = fd.get('photo');
  const hasFile = file instanceof File && file.size > 0;

  const errors: ShareState['errors'] = [];
  if (!hasFile) errors.push({ field: 'photo', message: 'Choose a photo' });
  else if (!IMAGE_TYPES.includes(file.type)) errors.push({ field: 'photo', message: 'The photo needs to be a JPG, PNG or WebP' });
  else if (file.size > MAX_BYTES) errors.push({ field: 'photo', message: 'That photo is too large. Try a smaller one' });
  if (!caption) errors.push({ field: 'caption', message: 'Add a short caption' });
  if (!event) errors.push({ field: 'event', message: 'Say where or when it was taken' });
  if (!name) errors.push({ field: 'name', message: 'Add your name' });
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push({ field: 'email', message: 'Check your email address' });
  if (fd.get('permission') !== 'on') errors.push({ field: 'permission', message: 'Confirm you have permission to share it' });

  const values: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (typeof v === 'string') values[k] = v;
  if (errors.length) return { ok: false, errors, values };

  try {
    const payload = await getCms();
    const photo = file as File;
    const media = await payload.create({
      collection: 'media',
      // What screen readers say for the image. Without one, the caption stands in
      // until an editor writes a description when approving.
      data: { alt: describe || caption },
      file: { data: Buffer.from(await photo.arrayBuffer()), mimetype: photo.type, name: photo.name, size: photo.size },
      overrideAccess: true,
    });
    await payload.create({
      collection: 'gallery',
      data: {
        photo: media.id,
        caption,
        event,
        review: 'waiting',
        sharedBy: name,
        sharedByEmail: email || undefined,
        sortDate: new Date().toISOString(),
      },
      overrideAccess: true,
    });
  } catch (e) {
    console.error('Photo share failed', e);
    const { email: contact } = await getLinks().catch(() => ({ email: 'info@mlcollective.org' }));
    return {
      ok: false,
      errors: [{ field: 'form', message: `We couldn’t save that just now. Please try again, or email the photo to ${contact}.` }],
      values,
    };
  }
  return { ok: true, errors: [] };
}
