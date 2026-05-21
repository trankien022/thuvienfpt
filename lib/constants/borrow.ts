export const BORROW_DAYS = 14;
export const RENEWAL_DAYS = 14;
export const MAX_RENEWALS = 2;
export const RENEWAL_WINDOW_DAYS = 5;
export const RESERVATION_PIN_HOURS = 48;

export type RenewalReason =
  | 'not_active'
  | 'cap_reached'
  | 'too_early'
  | 'reservation_waiting'
  | 'overdue';

export const RENEWAL_REASON_TEXT: Record<RenewalReason, string> = {
  not_active: 'Chỉ có thể gia hạn sách đang được mượn',
  cap_reached: `Đã đạt giới hạn gia hạn (${MAX_RENEWALS} lần)`,
  too_early: `Chỉ có thể gia hạn trong ${RENEWAL_WINDOW_DAYS} ngày cuối trước hạn`,
  reservation_waiting: 'Có độc giả khác đang đặt giữ — vui lòng trả sách đúng hạn',
  overdue: 'Sách đã quá hạn — vui lòng mang trả thư viện',
};
