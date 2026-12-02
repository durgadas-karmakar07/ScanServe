import { NUMBERS, STEPS } from './content.js';
import SectionHeading from './SectionHeading.jsx';

// The four steps of an order as numbered cards, then the numbers that matter to an owner.
export default function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-title" className="scroll-mt-18 bg-bg">
      <div className="mx-auto max-w-[1200px] px-4 py-20 sm:px-8 lg:py-28">
        <SectionHeading
          id="how-title"
          eyebrow="How it works"
          title="Four steps. One tap for your staff."
          text="From the QR on the wall to the money in your UPI account, nobody has to shout, write or remember an order."
        />
        <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, title, text }, index) => (
            <li key={title} className="flex flex-col gap-4 rounded-card bg-surface p-6 shadow-card">
              <div className="flex items-center justify-between">
                <span className="flex size-12 items-center justify-center rounded-full bg-accent-soft text-accent">
                  <Icon size={24} aria-hidden="true" />
                </span>
                <span aria-hidden="true" className="font-serif text-h1 text-border">
                  {String(index + 1).padStart(2, '0')}
                </span>
              </div>
              <h3 className="font-serif text-h2">{title}</h3>
              <p className="text-base text-text-muted">{text}</p>
            </li>
          ))}
        </ol>
        <dl className="mt-12 grid grid-cols-2 gap-y-8 rounded-card bg-night px-6 py-8 text-white lg:grid-cols-4 lg:px-10">
          {NUMBERS.map(({ value, label }) => (
            <div key={label} className="flex flex-col gap-1 px-2">
              <dt className="order-2 text-base text-white/75">{label}</dt>
              <dd className="order-1 font-serif text-section text-accent-on-night">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
