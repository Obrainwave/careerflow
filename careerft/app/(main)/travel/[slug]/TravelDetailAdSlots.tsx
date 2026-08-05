'use client';
import AdSlot from '../../components/AdSlot';

export function TravelDetailAdSlotInFeed() {
  return <AdSlot page="travel_details" position="in_feed" className="my-8" />;
}

export function TravelDetailAdSlotSidebar() {
  return <AdSlot page="travel_details" position="right_sidebar" className="mb-6" />;
}
