import type { NextConfig } from "next";

// The launch switch for the swing quiz. While false, /quiz works for anyone with the link
// (so it can be tested on the live site) but the bio links still go to the home page.
// Set to true and deploy when the quiz is ready for traffic.
const QUIZ_LIVE = false;

const nextConfig: NextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  // Short bio links (/ig, /tt, /yt, /fb) that add utm tags, so Google Analytics and Ledge
  // credit each platform. Temporary redirects, so the tags and the destination can change later.
  // They go to the home page until QUIZ_LIVE is true, then to the swing quiz.
  async redirects() {
    const bio = (source: string) =>
      `${QUIZ_LIVE ? '/quiz' : '/'}?utm_source=${source}&utm_medium=social&utm_campaign=bio`;
    return [
      { source: '/ig', destination: bio('instagram'), permanent: false },
      { source: '/tt', destination: bio('tiktok'), permanent: false },
      { source: '/yt', destination: bio('youtube'), permanent: false },
      { source: '/fb', destination: bio('facebook'), permanent: false },
    ];
  },
};

export default nextConfig;
