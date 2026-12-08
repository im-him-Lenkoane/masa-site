import Link from 'next/link';
import './globals.css';
import { LEVELS, NAV } from '../lib/site';

export const metadata = {
  title: { default: 'MASA Learn | Free study material for South African learners', template: '%s | MASA Learn' },
  description: 'Free study material for South African learners, from Grade R to university.',
};

export const viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang='en'>
      <body>
        <a className='skip' href='#main'>Skip to content</a>
        <header className='site-header'>
          <div className='wrap bar'>
            <Link href='/' className='brand' aria-label='MASA home'>
              <span className='wordmark'>MASA</span>
              <span className='tag'>Men of Applied Sciences &amp; Arts</span>
            </Link>
            <nav aria-label='Main'>
              <ul className='nav'>
                {NAV.map((n) => (
                  <li key={n.href}><Link href={n.href}>{n.label}</Link></li>
                ))}
                <li><Link className='btn btn-red' href='/login'>Learner login</Link></li>
              </ul>
            </nav>
          </div>
        </header>
        <main id='main'>{children}</main>
        <footer>
          <div className='wrap'>
            <div className='fgrid'>
              <div><h2>MASA Learn</h2><p>Free study material for South African learners, from Grade R to university.</p></div>
              <div><h2>Learn</h2><ul>{LEVELS.map((l) => (<li key={l.slug}><Link href={'/browse/' + l.slug}>{l.name}</Link></li>))}</ul></div>
              <div><h2>Take part</h2><ul><li><Link href='/repository'>Master repository</Link></li><li><Link href='/apply'>Apply</Link></li><li><Link href='/login'>Learner login</Link></li></ul></div>
              <div><h2>Information</h2><ul><li><Link href='/faqs'>Questions</Link></li><li><Link href='/contact'>Contact</Link></li><li><Link href='/policies/privacy'>Privacy notice</Link></li><li><Link href='/policies/terms'>Terms of use</Link></li></ul></div>
            </div>
            <p className='fine'>© 2026 MASA. We do not sell personal information.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
