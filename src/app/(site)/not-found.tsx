import Link from 'next/link';
import { getLinks } from '@/lib/cms';
import { OutlierArt } from '@/components/OutlierArt';

// Each section in its own colour, the same ones the section pages use.
const SECTIONS = [
  {
    href: '/research',
    title: 'Research',
    blurb: 'Papers, products and ongoing work by members',
    section: 'research',
  },
  {
    href: '/programmes',
    title: 'Programmes',
    blurb: 'Reading groups, mentorship, fellowships and more',
    section: 'programmes',
  },
  {
    href: '/initiatives',
    title: 'Initiatives',
    blurb: 'Indaba, workshops, fundraisers and grad school support',
    section: 'initiatives',
  },
  {
    href: '/about',
    title: 'About',
    blurb: 'Who we are, our organisers and Torchbearers',
    section: 'about',
  },
  {
    href: '/life',
    title: 'Life at MLC Africa',
    blurb: 'Research showcase, monthly wins and the gallery',
    section: 'life',
  },
] as const;

export default async function NotFound() {
  const { email } = await getLinks().catch(() => ({
    email: 'info@mlcollective.org',
  }));
  return (
    <main id="content" className="nf">
      <div className="wrap nf__hero">
        <div className="nf__text">
          <p className="nf__eyebrow">Error 404</p>
          <h1 className="h1 nf__title">This page is an outlier</h1>
          <p className="lead">
            We couldn’t find it with the rest of the site. It may have moved, or the link may be out of date.
          </p>
          <div className="btn-row">
            <Link href="/" className="btn btn--purple">
              Go to the homepage
            </Link>
            <Link href="/join" className="text-link">
              Join the community
            </Link>
          </div>
        </div>
        <div className="nf__art">
          <OutlierArt />
        </div>
      </div>

      <div className="nf__more">
        <div className="wrap">
          <h2 className="nf__more-title">Or explore</h2>
          <ul className="nf__grid">
            {SECTIONS.map((s) => (
              <li key={s.href} data-section={s.section}>
                <Link href={s.href} className="nf__card">
                  <span className="nf__card-title">
                    {s.title} <span aria-hidden="true">→</span>
                  </span>
                  <span className="nf__card-blurb">{s.blurb}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="nf__help">
            Followed a link from our site? Let us know at <a href={`mailto:${email}`}>{email}</a> and we’ll fix it.
          </p>
        </div>
      </div>
    </main>
  );
}
