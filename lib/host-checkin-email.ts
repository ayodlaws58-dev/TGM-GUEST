// Host check-in notification email for TGM Reception.
// Drop into your project (e.g. src/lib/email/host-check-in.ts) and send with Resend.

export type HostCheckInEmailInput = {
  hostName: string;
  visitorName: string;
  visitorPhone?: string | null;
  visitorCompany?: string | null;
  purpose?: string | null;
  locationName?: string | null;
  checkedInAt: Date;
  timeZone?: string; // IANA zone, e.g. "America/New_York"
};

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export function buildHostCheckInEmail(input: HostCheckInEmailInput) {
  const {
    hostName,
    visitorName,
    visitorPhone,
    visitorCompany,
    purpose,
    locationName,
    checkedInAt,
    timeZone = "UTC",
  } = input;

  const time = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  }).format(checkedInAt);

  const subject = `${visitorName} has arrived${locationName ? ` at ${locationName}` : ""}`;

  const rows: [string, string][] = [
    ["Visitor", visitorName],
    ...(visitorPhone ? [["Phone", visitorPhone] as [string, string]] : []),
    ...(visitorCompany ? [["Company", visitorCompany] as [string, string]] : []),
    ...(purpose ? [["Purpose", purpose] as [string, string]] : []),
    ...(locationName ? [["Location", locationName] as [string, string]] : []),
    ["Checked in", time],
  ];

  const text = [
    `Hi ${hostName},`,
    "",
    `${visitorName} has checked in at reception and is waiting for you.`,
    "",
    ...rows.map(([label, value]) => `${label}: ${value}`),
    "",
    "TGM Education Reception",
  ].join("\n");

  const rowsHtml = rows
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:6px 16px 6px 0;color:#6b7280;font-size:14px;">${escapeHtml(label)}</td>
          <td style="padding:6px 0;color:#111827;font-size:14px;font-weight:600;">${
            label === "Phone"
              ? `<a href="tel:${escapeHtml(value.replace(/[^\d+]/g, ""))}" style="color:#111827;text-decoration:underline;">${escapeHtml(value)}</a>`
              : escapeHtml(value)
          }</td>
        </tr>`
    )
    .join("");

  const html = `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="center">
          <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:12px;padding:32px;">
            <tr>
              <td>
                <p style="margin:0 0 8px;font-size:13px;color:#6b7280;letter-spacing:0.04em;text-transform:uppercase;">Visitor arrival</p>
                <h1 style="margin:0 0 16px;font-size:22px;color:#111827;">${escapeHtml(visitorName)} is here to see you</h1>
                <p style="margin:0 0 20px;font-size:15px;color:#374151;">Hi ${escapeHtml(hostName)}, your visitor has checked in at reception and is waiting.</p>
                <table role="presentation" cellpadding="0" cellspacing="0" style="border-top:1px solid #e5e7eb;padding-top:12px;">
                  ${rowsHtml}
                </table>
                <p style="margin:24px 0 0;font-size:12px;color:#9ca3af;">TGM Education Reception</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, html, text };
}

/* Usage with Resend:

import { Resend } from "resend";
import { buildHostCheckInEmail } from "./host-check-in";

const resend = new Resend(process.env.RESEND_API_KEY);

const { subject, html, text } = buildHostCheckInEmail({
  hostName: "Alex",
  visitorName: "Jordan Lee",
  visitorPhone: "+1 555 010 0199",
  visitorCompany: "Acme Ltd",
  purpose: "Interview",
  locationName: "Main Campus",
  checkedInAt: new Date(),
  timeZone: "America/New_York",
});

await resend.emails.send({
  from: "TGM Reception <reception@yourdomain.com>",
  to: hostEmail,
  subject,
  html,
  text,
});
*/