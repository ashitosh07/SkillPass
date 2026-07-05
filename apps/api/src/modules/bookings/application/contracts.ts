import { BookingFull } from './ports';

export interface BookingView {
  id: string;
  code: string;
  status: string;
  isEmergency: boolean;
  scheduledFor: Date | null;
  notes: string | null;
  estimatedTotal: number | null;
  finalTotal: number | null;
  cancelReason: string | null;
  customerId: string;
  service: { id: string; name: string; category: string };
  worker: { id: string; slug: string | null; headline: string | null } | null;
  address: {
    id: string;
    label: string;
    line1: string;
    line2: string | null;
    city: string;
    pincode: string;
    lat: number | null;
    lng: number | null;
  };
  photos: { phase: string; mediaKey: string }[];
  timeline: { fromStatus: string | null; toStatus: string; actorType: string; note: string | null; at: Date }[];
  createdAt: Date;
  updatedAt: Date;
}

export function toBookingView(b: BookingFull): BookingView {
  return {
    id: b.id,
    code: b.code,
    status: b.status,
    isEmergency: b.isEmergency,
    scheduledFor: b.scheduledFor,
    notes: b.notes,
    estimatedTotal: b.estimatedTotal ? b.estimatedTotal.toNumber() : null,
    finalTotal: b.finalTotal ? b.finalTotal.toNumber() : null,
    cancelReason: b.cancelReason,
    customerId: b.customerId,
    service: { id: b.service.id, name: b.service.name, category: b.service.category.name },
    worker: b.worker ? { id: b.worker.id, slug: b.worker.publicSlug, headline: b.worker.headline } : null,
    address: {
      id: b.address.id,
      label: b.address.label,
      line1: b.address.line1,
      line2: b.address.line2,
      city: b.address.city,
      pincode: b.address.pincode,
      lat: b.address.lat,
      lng: b.address.lng,
    },
    photos: b.photos.map((p) => ({ phase: p.phase, mediaKey: p.mediaKey })),
    timeline: b.events.map((e) => ({
      fromStatus: e.fromStatus,
      toStatus: e.toStatus,
      actorType: e.actorType,
      note: e.note,
      at: e.createdAt,
    })),
    createdAt: b.createdAt,
    updatedAt: b.updatedAt,
  };
}
