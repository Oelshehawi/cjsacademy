import type { Metadata } from 'next';
import { QUIZ_CONFIG } from '../quiz/config';

export const metadata: Metadata = {
  title: 'Privacy | CJS Golf Academy',
  description: 'What CJS Golf Academy collects on this website, why, and who it is shared with.',
  alternates: { canonical: '/privacy' },
};

// Plain-language privacy text. It describes what the site actually does; update it when the
// site collects something new. Not legal advice: have it reviewed before relying on it.
export default function PrivacyPage() {
  const { businessName, email } = QUIZ_CONFIG;
  const contact = email.replyTo;

  return (
    <main className='min-h-screen bg-gray-950 text-white'>
      <div className='mx-auto w-full max-w-2xl px-5 pb-20 pt-32'>
        <h1 className='text-3xl font-bold tracking-tight'>Privacy</h1>
        <p className='mt-3 text-white/60'>Last updated December 3, 2026</p>

        <div className='mt-8 space-y-8 leading-relaxed text-white/85 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-white [&_li]:mt-2 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5'>
          <section>
            <p>
              This page explains what {businessName} collects through this website, what we use it for and who we share it with. If anything here is unclear, write to{' '}
              <a href={`mailto:${contact}`} className='underline underline-offset-2'>
                {contact}
              </a>
              .
            </p>
          </section>

          <section>
            <h2>The swing quiz</h2>
            <p>When you take the swing quiz and ask for your result, we collect:</p>
            <ul>
              <li>your first name and email address;</li>
              <li>your answers to the eight quiz questions, including the area you play in, and the result they lead to;</li>
              <li>whether you ticked the box asking for golf tips and lesson offers by email, and when;</li>
              <li>how you reached the site: the page you first landed on, the page that linked to you, and any campaign tags in the link.</li>
            </ul>
            <p>We use this to show you your result, to email it to you, and to understand which of our posts and videos bring people to the quiz.</p>
            <p>
              We email your result once. We only send further emails (golf tips and lesson offers) if you ticked the box. Every email has an unsubscribe link, and unsubscribing takes effect straight away. If you join the online swing review waitlist,
              we use your email to tell you when it opens.
            </p>
            <p>The link to your result contains your name, email and answers in encrypted form, so that the page can show your result without an account. Anyone you forward that email to can open your result.</p>
          </section>

          <section>
            <h2>Booking a lesson</h2>
            <p>
              Lessons are booked on our coaches&rsquo; Google Calendar booking pages, which open in a new tab and are run by Google. When you press a Book button we record which offer you chose and how you reached the site. We don&rsquo;t record who you are
              at that point.
            </p>
          </section>

          <section>
            <h2>Cookies and analytics</h2>
            <ul>
              <li>
                We set one cookie of our own, called <code>ledge_touch</code>, which remembers for 90 days how you first and most recently reached the site (landing page, referring page, campaign tags). It is used for the purposes described above.
              </li>
              <li>We use Google Analytics to count visits and see which pages and buttons are used. Google sets its own cookies for this. We don&rsquo;t send your name or email to Google Analytics.</li>
            </ul>
          </section>

          <section>
            <h2>Who we share it with</h2>
            <ul>
              <li>
                <strong>Resend</strong>, the email service we use to store our contact list and send emails. It holds your name, email, quiz answers, result, consent choice and how you first reached the site.
              </li>
              <li>
                <strong>Our marketing agency.</strong> Submissions of the site&rsquo;s forms, including the swing quiz (and how the visitor reached the site, such as the referring page and campaign tags), are shared with the business&rsquo;s marketing
                agency to track and follow up enquiries. Which offers visitors choose to book is shared with the agency to measure which marketing brings bookings. The agency clears names, emails and answers from its records after 24 months.
              </li>
              <li>
                <strong>Google</strong>, for Google Analytics and the booking pages.
              </li>
            </ul>
            <p>We don&rsquo;t sell your information. Some of these services store data outside Canada.</p>
          </section>

          <section>
            <h2>Your choices</h2>
            <ul>
              <li>Unsubscribe from our emails with the link in any email.</li>
              <li>
                Ask to see, correct or delete what we hold about you by writing to{' '}
                <a href={`mailto:${contact}`} className='underline underline-offset-2'>
                  {contact}
                </a>
                .
              </li>
            </ul>
          </section>

          <section>
            <h2>Who we are</h2>
            <p>
              {businessName}
              {email.mailingAddress ? `, ${email.mailingAddress}` : ''}. Email:{' '}
              <a href={`mailto:${contact}`} className='underline underline-offset-2'>
                {contact}
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
