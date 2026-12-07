/** Digits only, country code 62, no plus sign. */
export const CONSULT_WA_NUMBER = '6281999554599';

export function consultWhatsAppUrl(number: string = CONSULT_WA_NUMBER): string {
  return `https://wa.me/${number}`;
}

/** Local display, for example 6281999554599 becomes 0819-9955-4599. */
export function consultWhatsAppDisplay(number: string = CONSULT_WA_NUMBER): string {
  const local = number.startsWith('62') ? `0${number.slice(2)}` : number;
  const groups = local.match(/.{1,4}/g);
  return groups ? groups.join('-') : local;
}

export function consultWhatsAppLabel(number: string = CONSULT_WA_NUMBER): string {
  return `WhatsApp: ${consultWhatsAppDisplay(number)} (wa.me/${number})`;
}
