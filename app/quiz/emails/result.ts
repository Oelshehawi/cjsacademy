// The result email: the one email this build sends, straight after sign-up. Plain and short,
// one link. Edit the wording here. Every email names the sender, gives the mailing address
// and has an unsubscribe link (Canada's anti-spam law).
import { ONLINE_REVIEW, onlineReviewLive } from '../../online-review/config';
import { QUIZ_CONFIG } from '../config';
import { FAULTS } from '../drills';
import { money } from '../offer';
import type { Fault } from '../rules';

export type ResultEmailInput = {
  firstName: string;
  fault: Fault;
  // Metro Vancouver: gets the first-lesson offer. Otherwise the online review (or, before it
  // is on sale, the waitlist line).
  local: boolean;
  locationLabel: string;
  // "Thursday, December 10", and whether that day has already passed (a retake).
  deadlineLabel: string;
  pastDeadline: boolean;
  // Whether they ticked the email consent box.
  consent: boolean;
  resultUrl: string;
  unsubscribeUrl: string;
};

type Block = string | { link: string; label: string };

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function resultEmail(input: ResultEmailInput): { subject: string; html: string; text: string } {
  const { offer, email, businessName } = QUIZ_CONFIG;
  const fault = FAULTS[input.fault];

  const body: Block[] = [
    `Hi ${input.firstName},`,
    `Thanks for taking the swing quiz. Here's what your answers point to as the thing costing you the most strokes.`,
    `${fault.title}. ${fault.why[0]}`,
    `The drill we'd start with is called "${fault.drill.name}". The steps are on your result page:`,
    { link: input.resultUrl, label: 'Open my result' },
  ];

  if (input.local && !input.pastDeadline) {
    const cap = offer.monthlyCap ? ` We take ${offer.monthlyCap} of these each month.` : '';
    body.push(
      `You play in ${input.locationLabel}, so you can also book a ${offer.name} with us: ${offer.minutes} minutes for ${money(offer.offerPrice)} instead of ${money(offer.regularPrice)}, for new students. That price is held for you until the end of ${input.deadlineLabel}.${cap} The Book button is on the same page.`,
    );
  } else if (input.local) {
    body.push(`A first lesson with us is ${offer.minutes} minutes for ${money(offer.regularPrice)}. The Book button is on the same page.`);
  } else if (onlineReviewLive()) {
    body.push(
      `Our lessons are in Metro Vancouver, so for golfers further away we do an ${ONLINE_REVIEW.name}: you send two clips of your swing, and within ${ONLINE_REVIEW.turnaroundHours} hours a coach sends back a video with the two things to fix first and a drill for each. It's ${money(ONLINE_REVIEW.price)}, and the button is on the same page.`,
    );
  } else {
    body.push(
      `We're planning an online swing review for golfers outside Metro Vancouver. If you'd like to hear when it opens, tap "Join the waitlist" on the same page.`,
    );
  }

  body.push(`${email.signature}\n${businessName}`);

  const footer = [
    input.consent
      ? `You're getting this because you took the swing quiz at cjsgolfacademy.ca and asked for golf tips and lesson offers from ${businessName}.`
      : `You're getting this one email because you asked for your swing quiz result at cjsgolfacademy.ca. You didn't ask for more, so we won't send any.`,
    `${businessName}, ${email.mailingAddress}`,
  ];

  const text = [
    ...body.map((block) => (typeof block === 'string' ? block : `${block.label}: ${block.link}`)),
    '--',
    ...footer,
    `Unsubscribe: ${input.unsubscribeUrl}`,
  ].join('\n\n');

  const paragraph = 'margin:0 0 16px;font-size:16px;line-height:1.5;color:#1f2937;';
  const small = 'margin:0 0 8px;font-size:13px;line-height:1.5;color:#6b7280;';
  const html = `<!doctype html>
<html lang="en">
<body style="margin:0;padding:24px 16px;background:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<div style="max-width:560px;margin:0 auto;">
${body
  .map((block) =>
    typeof block === 'string'
      ? `<p style="${paragraph}">${escapeHtml(block).replace(/\n/g, '<br>')}</p>`
      : `<p style="${paragraph}"><a href="${escapeHtml(block.link)}" style="display:inline-block;background:#059669;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:8px;">${escapeHtml(block.label)}</a></p>`,
  )
  .join('\n')}
<hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0 16px;">
${footer.map((line) => `<p style="${small}">${escapeHtml(line)}</p>`).join('\n')}
<p style="${small}"><a href="${escapeHtml(input.unsubscribeUrl)}" style="color:#6b7280;">Unsubscribe</a></p>
</div>
</body>
</html>`;

  const subject = `${input.firstName}, your swing quiz result`;
  return { subject, html, text };
}
