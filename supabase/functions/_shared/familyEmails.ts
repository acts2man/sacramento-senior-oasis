// Every email a family gets after sending an inquiry. Pure code: each function
// returns { subject, html, text }, so the wording can be tested and previewed
// without sending anything.

import { formatCallTime } from "./schedule.ts";

export const SITE_URL = "https://sacramentoelderlycare.com";
const BRAND = "Sacramento Assisted Living Directory";

export interface FamilyLead {
  id: string;
  full_name: string;
  phone?: string | null;
  inquiry_for_community?: string | null;
  inquiry_for_city?: string | null;
}

export interface Email {
  subject: string;
  html: string;
  text: string;
}

export const esc = (s: string | null | undefined) =>
  (s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!)
  );

// Names come from a public form. Anything that doesn't look like a name or a
// place is left out, so the form can't be used to mail someone a message.
const LINKISH = /https?:|www\.|[/@<>]|\.(com|net|org|io|co|ru|info|xyz)\b/i;

export function firstName(lead: Pick<FamilyLead, "full_name">): string | null {
  const first = lead.full_name.trim().split(/\s+/)[0] ?? "";
  return /^[\p{L}\p{M}'’.-]{1,30}$/u.test(first) && !LINKISH.test(first) ? first : null;
}

export function topic(lead: FamilyLead): string | null {
  const community = lead.inquiry_for_community?.trim();
  if (community && community.length <= 100 && !LINKISH.test(community)) return community;
  const city = lead.inquiry_for_city?.trim();
  if (city && city.length <= 40 && !LINKISH.test(city)) return `senior care in ${city}`;
  return null;
}

export const nextStepsUrl = (leadId: string) => `${SITE_URL}/next-steps/${leadId}`;
export const questionsUrl = (leadId: string) => `${nextStepsUrl(leadId)}?step=questions`;
export const stopUrl = (leadId: string) => `${nextStepsUrl(leadId)}?step=stop`;

type Block =
  | { p: string }
  | { list: string[] }
  | { button: string; url: string }
  | { link: string; url: string; before?: string };

/** `mailingAddress` and the stop link go on follow-ups, not on receipts. */
function render(
  lead: FamilyLead,
  subject: string,
  blocks: Block[],
  footer?: { mailingAddress?: string | null },
): Email {
  const name = firstName(lead);
  const hello = name ? `Hi ${name},` : "Hello,";
  const p = 'style="margin:0 0 16px;"';
  const html = blocks.map((b) => {
    if ("p" in b) return `<p ${p}>${esc(b.p)}</p>`;
    if ("list" in b) {
      return `<ul style="margin:0 0 16px;padding-left:22px;">${b.list
        .map((i) => `<li style="margin-bottom:6px;">${esc(i)}</li>`).join("")}</ul>`;
    }
    if ("button" in b) {
      return `<p style="margin:24px 0;"><a href="${esc(b.url)}" style="display:inline-block;background:#0A5C5C;color:#ffffff;text-decoration:none;font-weight:600;font-size:17px;padding:14px 24px;border-radius:8px;">${esc(b.button)}</a></p>`;
    }
    return `<p ${p}>${b.before ? `${esc(b.before)} ` : ""}<a href="${esc(b.url)}" style="color:#0A5C5C;">${esc(b.link)}</a></p>`;
  }).join("\n");
  const text = blocks.map((b) => {
    if ("p" in b) return b.p;
    if ("list" in b) return b.list.map((i) => `- ${i}`).join("\n");
    if ("button" in b) return `${b.button}:\n${b.url}`;
    return `${b.before ? `${b.before} ` : ""}${b.link}:\n${b.url}`;
  }).join("\n\n");

  const address = footer?.mailingAddress?.trim();
  return {
    subject,
    html: `<!doctype html><html lang="en"><body style="margin:0;background:#f6f8f8;padding:24px 12px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1f2d2d;">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #dfe6e6;border-radius:12px;">
<div style="padding:18px 28px;border-bottom:1px solid #dfe6e6;font-weight:700;color:#0A5C5C;">${BRAND}</div>
<div style="padding:26px 28px 12px;font-size:16px;line-height:1.6;">
<p ${p}>${esc(hello)}</p>
${html}
<p ${p}>${BRAND}</p>
</div>
<div style="padding:16px 28px;border-top:1px solid #dfe6e6;font-size:13px;line-height:1.5;color:#526060;">
<a href="${SITE_URL}" style="color:#0A5C5C;">sacramentoelderlycare.com</a>${
      footer
        ? `<br>You got this email because you asked us about senior care. <a href="${esc(stopUrl(lead.id))}" style="color:#0A5C5C;">Stop these emails</a>.${address ? `<br>${esc(address)}` : ""}`
        : ""
    }
</div>
</div>
</body></html>`,
    text: `${hello}\n\n${text}\n\n${BRAND}\n${SITE_URL}\n${
      footer
        ? `\nYou got this email because you asked us about senior care.\nStop these emails: ${stopUrl(lead.id)}\n${address ? `${address}\n` : ""}`
        : ""
    }`,
  };
}

/** Sent right after the form. `booking` is false until call times are open. */
export function confirmationEmail(lead: FamilyLead, booking: boolean): Email {
  const t = topic(lead);
  const thanks = `Thank you for reaching out${t ? ` about ${t}` : ""}. We have your request.`;
  const facts: Block = {
    list: [
      "Our help is free for families.",
      "We never sell your information. Only our senior advisors see it.",
      "We check each home's license with the California Department of Social Services.",
    ],
  };
  if (!booking) {
    return render(lead, "We got your request", [
      { p: thanks },
      { p: "A senior advisor will call you as soon as possible at the number you gave us." },
      { before: "Have 2 minutes?", link: "Tell us a little more before we talk", url: questionsUrl(lead.id) },
      facts,
      { p: "Have a question now? Just reply to this email." },
    ]);
  }
  return render(lead, "We got your request. When can we talk?", [
    { p: thanks },
    { p: "The best next step is a short phone call. In about 15 minutes, we can hear what's going on, answer your questions, and talk through which homes may fit." },
    { button: "Pick a time for a 15-minute call", url: nextStepsUrl(lead.id) },
    { before: "Have 2 minutes?", link: "Tell us a little more before we talk", url: questionsUrl(lead.id) },
    { p: "You don't have to book a time. A senior advisor will still call you as soon as possible at the number you gave us." },
    facts,
    { p: "Have a question now? Just reply to this email." },
  ]);
}

export function nextDayEmail(
  lead: FamilyLead,
  opts: { answered: boolean; mailingAddress?: string | null },
): Email {
  const t = topic(lead);
  const blocks: Block[] = [
    { p: `You recently asked us about ${t ?? "senior care"}. Finding the right place is a lot to sort through, and we can help.` },
    { p: "On a 15-minute call, we can talk about:" },
    { list: ["What kind of care fits your situation", "What it may cost each month", "Which homes to look at first"] },
    { button: "Pick a time for a 15-minute call", url: nextStepsUrl(lead.id) },
  ];
  if (!opts.answered) {
    blocks.push({
      before: "Not ready to talk?",
      link: "Answer a few quick questions instead",
      url: questionsUrl(lead.id),
    });
  }
  blocks.push({ p: "You can also reply to this email. If we've already talked, please ignore this note." });
  return render(lead, "Can we help with your search?", blocks, opts);
}

export function finalEmail(lead: FamilyLead, opts: { mailingAddress?: string | null }): Email {
  const t = topic(lead);
  return render(lead, "Our last note about your request", [
    { p: `This is the last email we'll send about your request${t ? ` for ${t}` : ""}.` },
    { p: "If you're still looking, we're glad to help. The call is free, and you don't have to decide anything." },
    { button: "Pick a time for a 15-minute call", url: nextStepsUrl(lead.id) },
    { p: "If you've found a place or your plans have changed, there's nothing you need to do. We wish you and your family well." },
  ], opts);
}

export function callBookedEmail(lead: FamilyLead, callAt: string, changed: boolean): Email {
  const when = formatCallTime(callAt);
  const phone = lead.phone && /^[\d\s()+.x-]{7,30}$/i.test(lead.phone.trim()) ? lead.phone.trim() : null;
  return render(lead, `Your call is ${changed ? "now " : ""}set for ${when.replace(" Pacific time", "")}`, [
    { p: `A senior advisor will call you on ${when}${phone ? ` at ${phone}` : ""}. The call takes about 15 minutes.` },
    { p: "It helps to have these in mind, but don't worry if you're not sure:" },
    { list: ["What your loved one needs help with each day", "The area you'd like", "A rough monthly budget"] },
    { before: "Need a different time?", link: "Change your call", url: nextStepsUrl(lead.id) },
    { p: "If the phone number is wrong, reply to this email with the right one." },
  ]);
}
