'use client';
import AdSlot from '../../components/AdSlot';

export function CompanyDetailAdSlotInFeed() {
  return (
    <>
      <AdSlot page="companies" position="below_header" className="my-6" />
      <AdSlot page="companies" position="in_feed" className="mb-6" />
    </>
  );
}
