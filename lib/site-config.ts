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
