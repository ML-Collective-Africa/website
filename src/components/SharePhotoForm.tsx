'use client';

import Link from 'next/link';
import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from 'react';
import { CheckIcon, ChevronRight } from '@/components/icons';
import { sharePhoto, type ShareState } from '@/lib/actions/sharePhoto';

const INITIAL: ShareState = { ok: false, errors: [] };

// Phone photos are often 5 to 15 MB, but the site accepts about 4 MB per upload.
// Shrink anything big to at most 2400px on its longest side, as a good-quality JPEG.
const MAX_SIDE = 2400;
const KEEP_UNDER = 3 * 1024 * 1024;

async function shrink(file: File): Promise<File | null> {
  const small = file.size <= KEEP_UNDER && ['image/jpeg', 'image/png', 'image/webp'].includes(file.type);
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    // The browser can't read it (for example HEIC on some browsers). Send it as is
    // if it's already fine, otherwise ask for another format.
    return small ? file : null;
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  if (small && scale === 1) {
    bitmap.close();
    return file;
  }
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.85));
  if (!blob) return small ? file : null;
  return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
}

export function SharePhotoForm() {
  const [state, action, pending] = useActionState(sharePhoto, INITIAL);
  const [preparing, setPreparing] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [preview, setPreview] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const summaryRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (state.ok) setDone(true);
    else if (state.errors.length) summaryRef.current?.focus();
  }, [state]);
  useEffect(() => {
    if (done) doneRef.current?.focus();
  }, [done]);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const file = fd.get('photo');
    setPhotoError('');
    if (file instanceof File && file.size > 0) {
      setPreparing(true);
      const ready = await shrink(file);
      setPreparing(false);
      if (!ready) {
        setPhotoError('We couldn’t read that photo. Try saving it as a JPG or PNG first.');
        return;
      }
      fd.set('photo', ready);
    }
    startTransition(() => action(fd));
  }

  const err = (f: ShareState['errors'][number]['field']) =>
    f === 'photo' && photoError ? photoError : state.errors.find((x) => x.field === f)?.message;
  const v = (k: string) => state.values?.[k];
  const busy = preparing || pending;

  if (done) {
    return (
      <div className="wrap submit">
        <Breadcrumb />
        <section aria-live="polite" className="submit-done">
          <span aria-hidden="true" className="submit-done__icon">
            <CheckIcon />
          </span>
          <h1 ref={doneRef} tabIndex={-1} style={{ margin: 0, fontSize: 32, fontWeight: 700 }}>
            Thanks for sharing
          </h1>
          <p className="prose">
            An organiser will look at your photo and add it to the Gallery, usually within a week.
          </p>
          <div className="btn-row" style={{ gap: 20, paddingTop: 4 }}>
            <Link href="/life/gallery" className="btn btn--fill">
              Back to the Gallery
            </Link>
            <button
              type="button"
              className="link-button"
              onClick={() => {
                setDone(false);
                setPreview(null);
                setFormKey((k) => k + 1);
              }}
            >
              Share another
            </button>
          </div>
        </section>
      </div>
    );
  }

  const shown = [...state.errors.filter((x) => !(x.field === 'photo' && photoError))];
  if (photoError) shown.unshift({ field: 'photo', message: photoError });

  return (
    <div className="wrap submit">
      <Breadcrumb />
      <div className="submit__grid">
        <div className="submit__main">
          <h1 className="h1">Share a photo</h1>
          <p className="prose">
            At a conference, starting grad school, presenting a poster, or at a meetup? Share a photo and we’ll add it to the
            Gallery. An organiser checks every photo before it goes up.
          </p>

          {shown.length > 0 && (
            <div role="alert" tabIndex={-1} ref={summaryRef} className="error-summary">
              <strong>
                {shown.some((x) => x.field === 'form')
                  ? 'We couldn’t send this'
                  : `${shown.length === 1 ? 'One thing needs' : `${['Two', 'Three', 'Four', 'Five', 'Six'][shown.length - 2] ?? shown.length} things need`} fixing before you send`}
              </strong>
              {shown.map((x) =>
                x.field === 'form' ? (
                  <span key={x.field}>{x.message}</span>
                ) : (
                  <a key={x.field} href={`#f-${x.field}`}>
                    {x.message}
                  </a>
                ),
              )}
            </div>
          )}

          <form key={formKey} onSubmit={onSubmit} noValidate className="submit__form">
            <div className="hp" aria-hidden="true">
              <label>
                Leave this empty <input type="text" name="website" tabIndex={-1} autoComplete="off" />
              </label>
            </div>

            <div className="field">
              <label htmlFor="f-photo" className="field__label">
                Photo
              </label>
              <span id="photo-hint" className="field__hint">
                A JPG, PNG or WebP. Large photos are made smaller before sending.
              </span>
              {err('photo') && <span className="field__error">{err('photo')}</span>}
              <input
                id="f-photo"
                name="photo"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                aria-describedby="photo-hint"
                aria-invalid={Boolean(err('photo'))}
                style={{ fontSize: 15, padding: '10px 0' }}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  setPhotoError('');
                  setPreview(f ? URL.createObjectURL(f) : null);
                }}
              />
              {preview && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt="" className="share-preview" />
              )}
            </div>

            <div className="field">
              <label htmlFor="f-caption" className="field__label">
                Caption
              </label>
              <span id="caption-hint" className="field__hint">
                Who’s in it and what’s happening, in one line.
              </span>
              {err('caption') && <span className="field__error">{err('caption')}</span>}
              <input
                id="f-caption"
                name="caption"
                type="text"
                className="input"
                maxLength={200}
                placeholder="For example, Ada presenting her poster on Yoruba speech recognition"
                defaultValue={v('caption')}
                aria-invalid={Boolean(err('caption'))}
                aria-describedby="caption-hint"
              />
            </div>

            <div className="field">
              <label htmlFor="f-describe" className="field__label">
                Describe the photo <span style={{ fontWeight: 400, color: 'var(--text-2)' }}>(optional)</span>
              </label>
              <span id="describe-hint" className="field__hint">
                What someone would see in it, for people using screen readers.
              </span>
              <textarea
                id="f-describe"
                name="describe"
                rows={2}
                maxLength={300}
                className="textarea"
                placeholder="For example, Ada pointing at a chart on her poster while two people listen"
                defaultValue={v('describe')}
                aria-describedby="describe-hint"
              />
            </div>

            <div className="field">
              <label htmlFor="f-event" className="field__label">
                Where or when
              </label>
              {err('event') && <span className="field__error">{err('event')}</span>}
              <input
                id="f-event"
                name="event"
                type="text"
                className="input"
                maxLength={120}
                placeholder="For example, Deep Learning Indaba 2026"
                defaultValue={v('event')}
                aria-invalid={Boolean(err('event'))}
              />
            </div>

            <div className="form-grid form-grid--280">
              <div className="field">
                <label htmlFor="f-name" className="field__label">
                  Your name
                </label>
                {err('name') && <span className="field__error">{err('name')}</span>}
                <input id="f-name" name="name" type="text" autoComplete="name" className="input" defaultValue={v('name')} aria-invalid={Boolean(err('name'))} />
              </div>
              <div className="field">
                <label htmlFor="f-email" className="field__label">
                  Your email <span style={{ fontWeight: 400, color: 'var(--text-2)' }}>(optional)</span>
                </label>
                {err('email') && <span className="field__error">{err('email')}</span>}
                <input
                  id="f-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  className="input"
                  defaultValue={v('email')}
                  aria-invalid={Boolean(err('email'))}
                  aria-describedby="email-hint"
                />
                <span id="email-hint" className="field__hint">
                  Only used if we have questions. It won’t appear on the site.
                </span>
              </div>
            </div>

            <label className="check" id="f-permission">
              <input type="checkbox" name="permission" defaultChecked={v('permission') === 'on'} />
              I took this photo or have permission to share it, and the people in it are happy for it to be on the MLC Africa
              website.
            </label>
            {err('permission') && <span className="field__error">{err('permission')}</span>}

            <div className="submit__actions">
              <button type="submit" className="btn btn--fill btn--lg" disabled={busy}>
                {preparing ? 'Preparing photo…' : pending ? 'Sending…' : 'Send for review'}
              </button>
              <Link href="/life/gallery" className="text-link">
                Cancel
              </Link>
            </div>
          </form>
        </div>

        <aside aria-label="Before you share" className="submit__aside">
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 600, color: 'var(--ink)' }}>Good to know</h2>
          <p>Photos of members out in the world work best: talks, posters, first days, meetups and celebrations.</p>
          <p>Ask the people in the photo before you share it. If anyone asks for a photo to come down, we’ll remove it.</p>
          <p>Have a video? Email the YouTube link to the organisers and we’ll add it.</p>
        </aside>
      </div>
    </div>
  );
}

function Breadcrumb() {
  return (
    <nav aria-label="Breadcrumb" style={{ fontSize: 14 }}>
      <ol className="crumbs">
        <li>
          <Link href="/life/gallery">Gallery</Link>
        </li>
        <li aria-hidden="true" style={{ display: 'flex' }}>
          <ChevronRight size={14} />
        </li>
        <li aria-current="page">Share a photo</li>
      </ol>
    </nav>
  );
}
