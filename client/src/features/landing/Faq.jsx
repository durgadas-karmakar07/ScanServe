import { Plus } from 'lucide-react';
import { FAQS } from './content.js';
import SectionHeading from './SectionHeading.jsx';

// Common questions as native <details>, so they open with a tap, Enter or Space and need no
// script.
export default function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="scroll-mt-18 bg-bg">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-20 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16 lg:py-28">
        <SectionHeading
          id="faq-title"
          align="left"
          eyebrow="FAQ"
          title="Questions café owners ask"
          text="Short answers about customers, the kitchen and the money."
        />
        <div className="flex flex-col gap-3">
          {FAQS.map(({ question, answer }) => (
            <details key={question} className="group rounded-card bg-surface shadow-card">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-card px-6 py-4 text-lg font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
                {question}
                <Plus
                  size={22}
                  aria-hidden="true"
                  className="shrink-0 text-accent transition-transform group-open:rotate-45"
                />
              </summary>
              <p className="px-6 pb-5 text-base text-text-muted">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
