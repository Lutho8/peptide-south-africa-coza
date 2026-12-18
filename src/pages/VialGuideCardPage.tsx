import { useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ConcentrationCard } from '@/components/vialGuide/ConcentrationCard';
import { findVialGuide } from '@/data/vialGuides';
import NotFound from './NotFound';

/** 1080×1350 share card used to render /vial-cards/<slug>.png for WhatsApp and email. */
export default function VialGuideCardPage() {
  const guide = findVialGuide(useParams().slug);
  if (!guide) return <NotFound />;
  return (
    <div className="inline-block bg-white">
      <Helmet><meta name="robots" content="noindex" /></Helmet>
      <ConcentrationCard guide={guide} variant="share" />
    </div>
  );
}
