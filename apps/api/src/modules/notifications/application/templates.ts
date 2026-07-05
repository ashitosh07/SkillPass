/**
 * Notification template codes and a plain-text renderer for dev channels.
 * Production channels (FCM/BSP) would map these to rich push/SMS/WhatsApp templates.
 */
export const NotificationTemplates = {
  BookingRequested: 'booking.requested',
  BookingAccepted: 'booking.accepted',
  BookingRejected: 'booking.rejected',
  BookingEnroute: 'booking.enroute',
  BookingArrived: 'booking.arrived',
  StartOtpIssued: 'booking.start_otp',
  BookingCompleted: 'booking.completed',
  BookingApproved: 'booking.approved',
  BookingCancelled: 'booking.cancelled',
  PaymentCaptured: 'payment.captured',
  ReviewPosted: 'review.posted',
  WorkerApproved: 'worker.approved',
  WorkerRejected: 'worker.rejected',
} as const;

export type NotificationTemplateCode = (typeof NotificationTemplates)[keyof typeof NotificationTemplates];

const RENDERERS: Record<string, (p: Record<string, unknown>) => string> = {
  [NotificationTemplates.BookingRequested]: (p) => `New job request: ${p.serviceName} (${p.bookingCode})`,
  [NotificationTemplates.BookingAccepted]: (p) => `Your booking ${p.bookingCode} was accepted by the worker.`,
  [NotificationTemplates.BookingRejected]: (p) => `Your booking ${p.bookingCode} was declined. We'll help you find another pro.`,
  [NotificationTemplates.BookingEnroute]: (p) => `Your professional is on the way for booking ${p.bookingCode}.`,
  [NotificationTemplates.BookingArrived]: (p) => `Your professional has arrived for booking ${p.bookingCode}.`,
  [NotificationTemplates.StartOtpIssued]: (p) => `Your job start code is ${p.code}. Share it only with your assigned worker.`,
  [NotificationTemplates.BookingCompleted]: (p) => `Job ${p.bookingCode} marked complete — please review and approve.`,
  [NotificationTemplates.BookingApproved]: (p) => `Booking ${p.bookingCode} was approved by the customer. Nice work!`,
  [NotificationTemplates.BookingCancelled]: (p) => `Booking ${p.bookingCode} was cancelled.${p.reason ? ` Reason: ${p.reason}` : ''}`,
  [NotificationTemplates.PaymentCaptured]: (p) => `Payment of ₹${p.amount} received for booking ${p.bookingCode}. Payout ₹${p.workerNet} is on its way.`,
  [NotificationTemplates.ReviewPosted]: (p) => `You received a new ${p.rating}★ review.`,
  [NotificationTemplates.WorkerApproved]: () => `Congratulations! Your worker profile has been approved. You can now accept jobs.`,
  [NotificationTemplates.WorkerRejected]: (p) => `Your worker application needs attention.${p.reason ? ` ${p.reason}` : ''}`,
};

export function renderTemplate(code: string, payload: Record<string, unknown>): string {
  return RENDERERS[code]?.(payload) ?? `Notification: ${code}`;
}
