// The Online Swing Review's two emails, sent when the golfer submits their clips:
// - to the coaches: the details and both clip links, with reply-to set to the golfer, so a
//   coach just replies with the review link;
// - to the golfer: a confirmation of what happens next, in the quiz emails' style, with the
//   mailing address. It is a transactional email (they bought something), so it has no
//   unsubscribe link and is sent whatever they chose about marketing email.
import { QUIZ_CONFIG } from '../quiz/config';
import { money } from '../quiz/offer';
import { ONLINE_REVIEW, dueLabel, payAfterUpload } from './config';

export type ReviewRequest = {
  name: string;
  email: string;
  handedness: 'right' | 'left';
  // "Slice", "Not taken" and so on; `fromQuiz` = read from their signed quiz link.
  quizResult: string;
  fromQuiz: boolean;
  wantsToFix: string;
  clips: { label: string; url: string; megabytes: number }[];
  // Whatever the payment provider added to the redirect (Stripe's session_id, Square's
  // orderId…), as "session_id cs_live_…".
  squareIds: string[];
  submittedAt: number;
};

type Block = string | { link: string; label: string };

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function render(body: Block[], footer: string[]): { html: string; text: string } {
  const text = [...body.map((block) => (typeof block === 'string' ? block : `${block.label}: ${block.link}`)), ...(footer.length ? ['--', ...footer] : [])].join('\n\n');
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
${footer.length ? `<hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0 16px;">\n${footer.map((line) => `<p style="${small}">${escapeHtml(line)}</p>`).join('\n')}` : ''}
</div>
</body>
</html>`;
  return { html, text };
}

export function coachEmail(request: ReviewRequest): { subject: string; html: string; text: string } {
  const price = money(ONLINE_REVIEW.price);
  const provider = ONLINE_REVIEW.paymentProvider;
  const payAfter = payAfterUpload();
  const due = dueLabel(request.submittedAt);
  const details: Block[] = [
    [
      `Name: ${request.name}`,
      `Email: ${request.email}`,
      `Handedness: ${request.handedness === 'left' ? 'Left-handed' : 'Right-handed'}`,
      `Quiz result: ${request.quizResult}${request.fromQuiz ? ' (from their quiz)' : ''}`,
    ].join('\n'),
    `What they want to fix:\n${request.wantsToFix || '(nothing written)'}`,
    ...request.clips.map((clip) => ({ link: clip.url, label: `${clip.label} clip (${clip.megabytes} MB)` })),
  ];
  const reply = `When it's done, reply to this email with the review video link (one anyone can open, such as an unlisted YouTube or Google Drive link): the reply goes straight to ${request.name}.`;
  const keep = `The clips are deleted automatically ${ONLINE_REVIEW.clips.keepDays} days after upload. Download them if you need them longer.`;

  if (payAfter) {
    const pay = ONLINE_REVIEW.paymentUrl
      ? `NOT PAID YET. They were sent the ${provider} payment link. Start once the ${price} payment from ${request.name} (${request.email}) shows in ${provider}; if nothing arrives within a day, send a reminder or a ${provider} invoice.`
      : `NOT PAID YET. Send ${request.name} a ${price} ${provider} invoice to ${request.email} ${ONLINE_REVIEW.invoiceWithin} (they've been told to expect it). Start once it's paid.`;
    const body: Block[] = [pay, `Due: ${ONLINE_REVIEW.turnaroundHours} hours after they pay.`, ...details, reply, keep];
    const { html, text } = render(body, []);
    return { subject: `${ONLINE_REVIEW.name}: ${request.name} (${request.quizResult}), awaiting payment`, html, text };
  }

  const body: Block[] = [
    `New ${ONLINE_REVIEW.name} (${price}). ${reply}`,
    `Due: ${due}`,
    ...details,
    request.squareIds.length
      ? `${provider} ids: ${request.squareIds.join(', ')}. Check the payment is in ${provider} before you start.`
      : `${provider} sent no payment id with this upload, so find the ${price} payment in ${provider} by name or email before you start.`,
    keep,
  ];
  const { html, text } = render(body, []);
  return { subject: `${ONLINE_REVIEW.name}: ${request.name} (${request.quizResult}), due ${due}`, html, text };
}

export function confirmationEmail(request: ReviewRequest): { subject: string; html: string; text: string } {
  const { email, businessName } = QUIZ_CONFIG;
  const firstName = request.name.split(' ')[0];
  const price = money(ONLINE_REVIEW.price);
  const video = `a video of about ${ONLINE_REVIEW.videoMinutes} minutes: the two things to fix first, why they matter, and a drill for each`;
  const body: Block[] = [`Hi ${firstName},`];
  if (payAfterUpload() && ONLINE_REVIEW.paymentUrl) {
    body.push(
      `Thanks, we have your two clips. The last step is the ${price} payment:`,
      { link: ONLINE_REVIEW.paymentUrl, label: `Pay ${price}` },
      `Once it's paid, a coach will watch your swing and email you ${video}, within ${ONLINE_REVIEW.turnaroundHours} hours.`,
    );
  } else if (payAfterUpload()) {
    body.push(
      `Thanks, we have your two clips. The last step is the ${price} payment: we'll email you an invoice ${ONLINE_REVIEW.invoiceWithin}, and you can pay it by card with its "Pay now" button.`,
      `Once it's paid, a coach will watch your swing and email you ${video}, within ${ONLINE_REVIEW.turnaroundHours} hours.`,
    );
  } else {
    body.push(`Thanks, we have your two clips. A coach will watch your swing and email you ${video}, by ${dueLabel(request.submittedAt)} (Pacific time).`);
  }
  body.push(
    `It will come to this address from ${email.replyTo}. If there's anything else you'd like us to know, or a clip you'd like to swap, just reply to this email.`,
    `${email.signature}\n${businessName}`,
  );
  const footer = [
    `You're getting this because you ${payAfterUpload() ? 'ordered' : 'bought'} an ${ONLINE_REVIEW.name} at cjsgolfacademy.ca and uploaded your clips. Your clips are deleted ${ONLINE_REVIEW.clips.keepDays} days after upload.`,
    `${businessName}, ${email.mailingAddress}`,
  ];
  const { html, text } = render(body, footer);
  return { subject: `${firstName}, we have your swing clips`, html, text };
}
