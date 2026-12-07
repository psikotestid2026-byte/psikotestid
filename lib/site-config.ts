/**
 * Public site constants.
 * The WhatsApp number appears only here.
 */
export const CONSULT_WA_NUMBER = "6281999554599";

export const CONSULT_WA_TEXT =
  "Halo, saya ingin konsultasi gratis tentang asesmen psikologi untuk perusahaan saya.";

export function consultWhatsAppHref(): string {
  return `https://wa.me/${CONSULT_WA_NUMBER}?text=${encodeURIComponent(CONSULT_WA_TEXT)}`;
}

/** Client portal. Signed-out visitors are sent to the login screen, which includes registration. */
export const HR_PORTAL_HREF = "/clients";

/** No standalone registration route exists. This is the admin account entry. */
export const ADMIN_SIGNUP_HREF = "/clients";

export const PARTICIPANT_LOGIN_HREF = "/clients/test/login";

/** Bare wa.me link used by screening report recommendations. */
export function consultWhatsAppUrl(number: string = CONSULT_WA_NUMBER): string {
  return `https://wa.me/${number}`;
}

/** Local display, for example 6281999554599 becomes 0819-9955-4599. */
export function consultWhatsAppDisplay(number: string = CONSULT_WA_NUMBER): string {
  const local = number.startsWith("62") ? `0${number.slice(2)}` : number;
  const groups = local.match(/.{1,4}/g);
  return groups ? groups.join("-") : local;
}

export function consultWhatsAppLabel(number: string = CONSULT_WA_NUMBER): string {
  return `WhatsApp: ${consultWhatsAppDisplay(number)} (wa.me/${number})`;
}
