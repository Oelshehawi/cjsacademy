import type { Metadata } from 'next';
import { ONLINE_REVIEW, onlineReviewLive, payAfterUpload } from '../online-review/config';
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
  const reviewLive = onlineReviewLive();

  return (
    <main className='min-h-screen bg-gray-950 text-white'>
      <div className='mx-auto w-full max-w-2xl px-5 pb-20 pt-32'>
        <h1 className='text-3xl font-bold tracking-tight'>Privacy</h1>
        <p className='mt-3 text-white/60'>Last updated {reviewLive ? 'December 15, 2026' : 'December 3, 2026'}</p>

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

          {reviewLive && (
            <section>
              <h2>The {ONLINE_REVIEW.name}</h2>
              {payAfterUpload() ? (
                <p>
                  When you order an {ONLINE_REVIEW.name}, you upload your clips first and then pay through {ONLINE_REVIEW.paymentProvider}, by its payment page or an invoice we email you. {ONLINE_REVIEW.paymentProvider} handles your card details; we never see them.
                </p>
              ) : (
                <p>
                  When you buy an {ONLINE_REVIEW.name}, you pay on {ONLINE_REVIEW.paymentProvider}&rsquo;s checkout page. {ONLINE_REVIEW.paymentProvider} handles your card details; we never see them. {ONLINE_REVIEW.paymentProvider} sends you back to our upload page with its order reference.
                </p>
              )}
              <p>On the upload page we collect:</p>
              <ul>
                <li>your name and email address, which hand you swing with, your swing quiz result and what you&rsquo;d like to fix;</li>
                <li>the two video clips of your swing you upload;</li>
                {!payAfterUpload() && <li>the payment reference {ONLINE_REVIEW.paymentProvider} adds to the page address, so we can match your upload to your payment.</li>}
              </ul>
              <p>
                We use these only to make your review: a coach watches your clips and emails you a video. We email you once to confirm we have your clips; that email is part of what you bought, so it is sent whatever you chose about our other emails.
              </p>
              <p>
                Your clips are stored with Vercel, our website host, at unlisted links that can&rsquo;t be guessed or searched for; anyone who has a link can open it. They are deleted automatically {ONLINE_REVIEW.clips.keepDays} days after upload. To have them
                deleted sooner, write to us.
              </p>
            </section>
          )}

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
                <strong>Resend</strong>, the email service we use to store our contact list and send emails. It holds your name, email, quiz answers, result, consent choice and how you first reached the site, and keeps a copy of the emails we send.
              </li>
              <li>
                <strong>Our marketing agency.</strong> Submissions of the site&rsquo;s forms, including the swing quiz{reviewLive ? ` and the ${ONLINE_REVIEW.name} upload (the details, not the clips)` : ''} (and how the visitor reached the site, such as the referring page and campaign tags), are shared with the business&rsquo;s marketing
                agency to track and follow up enquiries. Which offers visitors choose to book is shared with the agency to measure which marketing brings bookings. The agency clears names, emails and answers from its records after 24 months.
              </li>
              <li>
                <strong>Google</strong>, for Google Analytics and the booking pages.
              </li>
              {reviewLive && (
                <>
                  <li>
                    <strong>{ONLINE_REVIEW.paymentProvider}</strong>, which takes payment for the {ONLINE_REVIEW.name}.
                  </li>
                  <li>
                    <strong>Vercel</strong>, which hosts this website and stores the swing clips you upload.
                  </li>
                </>
              )}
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
