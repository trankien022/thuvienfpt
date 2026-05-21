import { appUrl, escapeHtml, formatVN, renderLayout } from './_layout';

export type RenderedEmail = { subject: string; html: string; text: string };

type BorrowReminderInput = {
  memberName: string;
  bookTitle: string;
  bookId: string;
  dueAt: Date;
  daysFromNow: number; // negative when overdue
};

export function renderBorrowDueSoon(i: BorrowReminderInput): RenderedEmail {
  const url = appUrl(`/books/${i.bookId}`);
  const subject = `Sách "${i.bookTitle}" sắp đến hạn trả`;
  const html = renderLayout({
    title: 'Sách sắp đến hạn',
    preheader: `Còn ${i.daysFromNow} ngày để trả "${i.bookTitle}".`,
    intro: `Xin chào <strong>${escapeHtml(i.memberName)}</strong>,`,
    body: `Cuốn sách <strong>${escapeHtml(i.bookTitle)}</strong> bạn đang mượn sẽ đến hạn trả vào <strong>${formatVN(i.dueAt)}</strong>. Vui lòng sắp xếp thời gian quay lại thư viện để trả sách đúng hạn.`,
    ctaLabel: 'Xem chi tiết',
    ctaUrl: url,
  });
  const text = `Xin chào ${i.memberName},\n\nCuốn "${i.bookTitle}" bạn đang mượn sẽ đến hạn trả vào ${formatVN(i.dueAt)}.\nXem chi tiết: ${url}\n\n— Thư Viện FPT`;
  return { subject, html, text };
}

export function renderBorrowDueToday(i: BorrowReminderInput): RenderedEmail {
  const url = appUrl(`/books/${i.bookId}`);
  const subject = `Hạn trả hôm nay: "${i.bookTitle}"`;
  const html = renderLayout({
    title: 'Hôm nay là hạn trả sách',
    preheader: `"${i.bookTitle}" đến hạn trả hôm nay.`,
    intro: `Xin chào <strong>${escapeHtml(i.memberName)}</strong>,`,
    body: `Cuốn <strong>${escapeHtml(i.bookTitle)}</strong> đến hạn trả <strong>hôm nay (${formatVN(i.dueAt)})</strong>. Trả sách đúng hạn giúp bạn tránh các phụ phí và để bạn đọc khác có thể mượn.`,
    ctaLabel: 'Xem chi tiết',
    ctaUrl: url,
  });
  const text = `Hôm nay là hạn trả cuốn "${i.bookTitle}" (${formatVN(i.dueAt)}).\n${url}\n\n— Thư Viện FPT`;
  return { subject, html, text };
}

export function renderBorrowOverdue(i: BorrowReminderInput, severity: 3 | 6 | 9): RenderedEmail {
  const url = appUrl(`/borrows`);
  const tone = severity === 3
    ? 'Cuốn sách bạn mượn đã quá hạn 3 ngày. Vui lòng trả sách sớm.'
    : severity === 6
      ? 'Cuốn sách đã quá hạn 6 ngày. Tài khoản của bạn có thể bị tạm khoá tính năng mượn.'
      : 'Cuốn sách đã quá hạn 9 ngày. Đây là email nhắc nhở cuối — vui lòng liên hệ thủ thư ngay.';
  const subject = `[Quá hạn ${severity} ngày] "${i.bookTitle}"`;
  const html = renderLayout({
    title: `Sách quá hạn ${severity} ngày`,
    preheader: `"${i.bookTitle}" quá hạn ${severity} ngày.`,
    intro: `Xin chào <strong>${escapeHtml(i.memberName)}</strong>,`,
    body: `${tone}<br><br>Hạn trả: <strong>${formatVN(i.dueAt)}</strong><br>Sách: <strong>${escapeHtml(i.bookTitle)}</strong>`,
    ctaLabel: 'Xem các sách của tôi',
    ctaUrl: url,
  });
  const text = `${tone}\nSách: "${i.bookTitle}" — hạn trả ${formatVN(i.dueAt)}.\n${url}\n\n— Thư Viện FPT`;
  return { subject, html, text };
}

type ReservationPinnedInput = {
  memberName: string;
  bookTitle: string;
  reservationId: string;
  expiresAt: Date;
};

export function renderReservationPinned(i: ReservationPinnedInput): RenderedEmail {
  const url = appUrl(`/borrows?tab=reservations`);
  const subject = `🎉 Sách "${i.bookTitle}" đã sẵn sàng cho bạn`;
  const html = renderLayout({
    title: 'Sách của bạn đã sẵn sàng',
    preheader: `Bạn có 48h để xác nhận mượn "${i.bookTitle}".`,
    intro: `Xin chào <strong>${escapeHtml(i.memberName)}</strong>,`,
    body: `Đến lượt bạn nhận cuốn <strong>${escapeHtml(i.bookTitle)}</strong>. Vui lòng xác nhận mượn trước <strong>${formatVN(i.expiresAt)}</strong>. Sau thời điểm này, sách sẽ được chuyển cho người tiếp theo trong hàng đợi.`,
    ctaLabel: 'Xác nhận mượn ngay',
    ctaUrl: url,
  });
  const text = `Đến lượt bạn nhận cuốn "${i.bookTitle}".\nXác nhận trước ${formatVN(i.expiresAt)}.\n${url}\n\n— Thư Viện FPT`;
  return { subject, html, text };
}

type ReservationExpiredInput = {
  memberName: string;
  bookTitle: string;
};

export function renderReservationExpired(i: ReservationExpiredInput): RenderedEmail {
  const url = appUrl(`/books`);
  const subject = `Hết hạn xác nhận: "${i.bookTitle}"`;
  const html = renderLayout({
    title: 'Bạn đã bỏ lỡ lượt mượn',
    intro: `Xin chào <strong>${escapeHtml(i.memberName)}</strong>,`,
    body: `Bạn đã không xác nhận mượn cuốn <strong>${escapeHtml(i.bookTitle)}</strong> trong 48 giờ kể từ khi đến lượt. Sách đã được chuyển cho người tiếp theo trong hàng đợi. Bạn có thể đặt giữ lại nếu muốn.`,
    ctaLabel: 'Khám phá kho sách',
    ctaUrl: url,
  });
  const text = `Bạn đã bỏ lỡ lượt mượn "${i.bookTitle}". Có thể đặt giữ lại nếu muốn.\n${url}\n\n— Thư Viện FPT`;
  return { subject, html, text };
}

export function renderReservationCancelledByDelete(i: ReservationExpiredInput): RenderedEmail {
  const url = appUrl(`/books`);
  const subject = `Đặt giữ bị huỷ: "${i.bookTitle}"`;
  const html = renderLayout({
    title: 'Đặt giữ chỗ đã bị huỷ',
    intro: `Xin chào <strong>${escapeHtml(i.memberName)}</strong>,`,
    body: `Cuốn <strong>${escapeHtml(i.bookTitle)}</strong> đã bị thư viện gỡ khỏi kho, do đó đặt giữ chỗ của bạn cũng được huỷ tự động. Vui lòng tham khảo các tài liệu khác trong kho sách.`,
    ctaLabel: 'Xem kho sách',
    ctaUrl: url,
  });
  const text = `Cuốn "${i.bookTitle}" đã bị gỡ khỏi kho; đặt giữ chỗ của bạn đã huỷ tự động.\n${url}\n\n— Thư Viện FPT`;
  return { subject, html, text };
}

type RequestedToLibrarianInput = {
  bookTitle: string;
  memberName: string;
  bookId: string;
};

export function renderBorrowRequestedToLibrarian(i: RequestedToLibrarianInput): RenderedEmail {
  const url = appUrl(`/borrows?tab=pending`);
  const subject = `Yêu cầu mượn mới: "${i.bookTitle}"`;
  const html = renderLayout({
    title: 'Có yêu cầu mượn mới',
    intro: `Xin chào,`,
    body: `<strong>${escapeHtml(i.memberName)}</strong> vừa gửi yêu cầu mượn cuốn <strong>${escapeHtml(i.bookTitle)}</strong>. Vui lòng xem và xử lý trong khu vực thủ thư.`,
    ctaLabel: 'Mở danh sách yêu cầu',
    ctaUrl: url,
  });
  const text = `${i.memberName} yêu cầu mượn "${i.bookTitle}".\n${url}\n\n— Thư Viện FPT`;
  return { subject, html, text };
}

type BorrowRenewedInput = {
  memberName: string;
  bookTitle: string;
  prevDueAt: Date;
  newDueAt: Date;
  renewalsLeft: number;
};

export function renderBorrowRenewed(i: BorrowRenewedInput): RenderedEmail {
  const url = appUrl('/borrows?tab=active');
  const subject = `Đã gia hạn — "${i.bookTitle}" — hạn mới ${formatVN(i.newDueAt)}`;
  const renewalsHint = i.renewalsLeft > 0
    ? `Bạn còn ${i.renewalsLeft} lần gia hạn cho cuốn này.`
    : 'Đây là lần gia hạn cuối — vui lòng trả sách đúng hạn để tránh quá hạn.';
  const html = renderLayout({
    title: 'Gia hạn thành công',
    preheader: `Hạn trả mới: ${formatVN(i.newDueAt)}.`,
    intro: `Xin chào <strong>${escapeHtml(i.memberName)}</strong>,`,
    body: `Bạn đã gia hạn cuốn <strong>${escapeHtml(i.bookTitle)}</strong>.<br><br>Hạn cũ: ${formatVN(i.prevDueAt)}<br>Hạn mới: <strong>${formatVN(i.newDueAt)}</strong><br><br>${renewalsHint}`,
    ctaLabel: 'Xem sách của tôi',
    ctaUrl: url,
  });
  const text = `Đã gia hạn "${i.bookTitle}".\nHạn cũ: ${formatVN(i.prevDueAt)}\nHạn mới: ${formatVN(i.newDueAt)}\n${renewalsHint}\n${url}\n\n— Thư Viện FPT`;
  return { subject, html, text };
}
