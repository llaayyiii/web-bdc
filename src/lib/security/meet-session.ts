import { MeetSession } from "../types/database";

export type PublicMeetSession = Omit<MeetSession, "qr_token">;

// Token 6 digit angka acak (000000-999999) agar QR ringkas saat diproyeksikan,
// mudah diketik cepat oleh mahasiswa, dan dirotasi setiap 1 menit di presenter.
export function createAttendanceToken(): string {
  const limit = 1_000_000;
  const maxUnbiased = Math.floor(0x1_0000_0000 / limit) * limit;
  const buf = new Uint32Array(1);
  let value: number;
  do {
    crypto.getRandomValues(buf);
    value = buf[0];
  } while (value >= maxUnbiased);
  return String(value % limit).padStart(6, "0");
}

export function toPublicMeetSession(session: MeetSession): PublicMeetSession {
  const { qr_token: _qrToken, ...publicSession } = session;
  return publicSession;
}
