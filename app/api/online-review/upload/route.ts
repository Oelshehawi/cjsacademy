// Client uploads for the Online Swing Review: the browser asks here for a short-lived token,
// then sends the clip straight to Vercel Blob (the video never passes through this server).
// Only the two clip names, video types and a size cap are allowed, each clip gets a random
// suffix (an unguessable link) and Vercel Blob deletes it after `keepDays`.
//
// Needs BLOB_READ_WRITE_TOKEN (added by connecting a Blob store to the project in Vercel).
import { handleUpload } from '@vercel/blob/client';
import type { HandleUploadBody } from '@vercel/blob/client';
import { ONLINE_REVIEW, onlineReviewLive } from '../../../online-review/config';
import { allow, clientIp } from '../../../lib/rateLimit';
import { isForeignOrigin } from '../../../lib/site';

const json = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

// "online-review/face-on.mov" and the like; the browser picks the extension from the file.
const PATHNAME = /^online-review\/(face-on|down-the-line)\.(mp4|m4v|mov|webm|3gp|avi)$/;

export async function POST(request: Request) {
  if (!onlineReviewLive()) return json(404, { error: 'not_found' });
  if (isForeignOrigin(request)) return json(403, { error: 'forbidden' });
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    console.error('Online review upload refused: BLOB_READ_WRITE_TOKEN is not set (connect a Blob store in Vercel).');
    return json(503, { error: 'not_configured' });
  }

  let body: HandleUploadBody;
  try {
    const text = await request.text();
    if (text.length > 10_000) return json(413, { error: 'too_large' });
    body = JSON.parse(text) as HandleUploadBody;
  } catch {
    return json(400, { error: 'invalid' });
  }

  // Two clips, plus a few retries.
  if (body?.type === 'blob.generate-client-token' && !allow(`review-upload:ip:${clientIp(request)}`, 12, 10 * 60_000)) {
    return json(429, { error: 'rate_limited' });
  }

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!PATHNAME.test(pathname)) throw new Error('pathname');
        return {
          allowedContentTypes: ['video/*'],
          maximumSizeInBytes: ONLINE_REVIEW.clips.maxMegabytes * 1024 * 1024,
          addRandomSuffix: true,
          ttlDays: ONLINE_REVIEW.clips.keepDays,
          validUntil: Date.now() + 60 * 60_000,
        };
      },
    });
    return json(200, result as unknown as Record<string, unknown>);
  } catch (error) {
    console.error(`Online review upload token refused: ${error instanceof Error ? error.message.slice(0, 100) : 'error'}`);
    return json(400, { error: 'refused' });
  }
}
