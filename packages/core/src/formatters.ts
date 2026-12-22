export function formatCurrency(value: number, locale = 'pt-BR', currency = 'BRL') {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatDate(value: string, locale = 'pt-BR') {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
  }).format(new Date(value));
}

export function formatDateTime(value: string, locale = 'pt-BR') {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export function formatPhone(phone: string) {
  return phone.replace(/\s+/g, ' ').trim();
}

const DEFAULT_TIME_ZONE = 'America/Sao_Paulo';

/** Fuso cadastrado pela profissional; vazio ou inválido cai no padrão, para um cadastro ruim não travar o envio. */
export function resolveTimeZone(timeZone?: string | null) {
  if (!timeZone) {
    return DEFAULT_TIME_ZONE;
  }

  try {
    return new Intl.DateTimeFormat('pt-BR', { timeZone }).resolvedOptions().timeZone;
  } catch {
    return DEFAULT_TIME_ZONE;
  }
}

/** Data e hora de um instante no fuso da profissional ("24/04/2026" e "14:00"), qualquer que seja o fuso do servidor. */
export function formatMessageDateTime(value: string, timeZone?: string | null) {
  const date = new Date(value);
  const resolvedTimeZone = resolveTimeZone(timeZone);

  return {
    date: date.toLocaleDateString('pt-BR', { timeZone: resolvedTimeZone }),
    time: date.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: resolvedTimeZone,
    }),
  };
}
