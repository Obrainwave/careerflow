'use client';
import AdSlot from '../AdSlot';

export function HomepageAdSlotBelowHeader() {
  return <AdSlot page="homepage" position="below_header" className="max-w-[1440px] mx-auto px-4 mt-4" />;
}

export function HomepageAdSlotAboveFooter() {
  return <AdSlot page="homepage" position="above_footer" className="max-w-[1440px] mx-auto px-4 mb-8" />;
}
