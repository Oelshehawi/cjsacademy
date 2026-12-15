import type { Metadata } from 'next';
import QuizFunnel from './QuizFunnel';

const title = 'Free 60-second swing quiz | CJS Golf Academy';
const description =
  "What's costing you the most strokes? Answer 8 quick questions and get your biggest swing fault, the drill to start fixing it and a practice plan for your level.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/quiz' },
  openGraph: { title, description, url: '/quiz', type: 'website', siteName: 'CJS Golf Academy', images: ['/og-image.png'] },
  twitter: { card: 'summary_large_image', title, description, images: ['/og-image.png'] },
};

export default function QuizPage() {
  return <QuizFunnel />;
}
