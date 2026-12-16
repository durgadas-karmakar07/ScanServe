import { useEffect } from 'react';
import InstallAppBanner from '../../components/InstallAppBanner.jsx';
import Faq from './Faq.jsx';
import HowItWorks from './HowItWorks.jsx';
import LandingClosing from './LandingClosing.jsx';
import LandingHeader from './LandingHeader.jsx';
import LandingHero from './LandingHero.jsx';
import Showcase from './Showcase.jsx';

// ScanServe's own front page at "/": what it is, how an order flows, the real screens, and
// the way in for café owners. Customers never land here; they come in through /m/:slug.
export default function LandingPage() {
  useEffect(() => {
    document.title = 'ScanServe · QR ordering for small cafés';
  }, []);

  return (
    <>
      <LandingHeader />
      <main>
        <LandingHero />
        <HowItWorks />
        <Showcase />
        <Faq />
      </main>
      <LandingClosing />
      <InstallAppBanner />
    </>
  );
}
