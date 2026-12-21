import { Resend } from "resend";

const resend = () => {
  const k = process.env.RESEND_API_KEY;
  return k ? new Resend(k) : null;
};

export async function sendApplicationReceived(to: string, name: string, orderNumber: string) {
  const r = resend();
  if (!r) return;
  await r.emails.send({
    from: process.env.MAIL_FROM!,
    to,
    subject: `We've received your Shure World application — ${orderNumber}`,
    html: [
      '<div style="font-family:Helvetica,Arial,sans-serif;max-width:560px;margin:0 auto">',
      '<h2 style="letter-spacing:-.03em">SHURE WORLD</h2>',
      `<p>Thanks for applying, ${name}.</p>`,
      "<p>Your application is filed and a human is reviewing the channel now. Expect 24 to 48 hours.</p>",
      `<p style="font:600 18px/1.4 monospace;background:#111;color:#d4ff00;padding:14px 18px;border-radius:8px">${orderNumber}</p>`,
      "<p>Nothing to pay, nothing to return. If it is approved, the gear is yours.</p>",
      '<p style="color:#666;font-size:12px">Shure World — creator program</p>',
      "</div>"
    ].join("")
  });
}

export async function sendApproved(to: string, name: string, orderNumber: string) {
  const r = resend();
  if (!r) return;
  await r.emails.send({
    from: process.env.MAIL_FROM!,
    to,
    subject: `Application approved — ${orderNumber}`,
    html: [
      '<div style="font-family:Helvetica,Arial,sans-serif;max-width:560px;margin:0 auto">',
      '<h2 style="letter-spacing:-.03em">SHURE WORLD</h2>',
      `<p>Hi ${name},</p>`,
      "<p>You are approved. Your kit is being packed and ships in 3 to 5 business days.</p>",
      `<p style="font:600 18px/1.4 monospace;background:#111;color:#d4ff00;padding:14px 18px;border-radius:8px">${orderNumber}</p>`,
      "<p>Keep the product. Post the review. That is the whole deal.</p>",
      "</div>"
    ].join("")
  });
}
