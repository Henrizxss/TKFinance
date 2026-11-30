export function parseCents(value: string): bigint | null {
  const normalized = value.trim().replace(",", ".");
  if (!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(normalized)) return null;

  const [whole, fraction = ""] = normalized.split(".");
  return BigInt(whole) * BigInt(100) + BigInt(fraction.padEnd(2, "0"));
}

export function formatCents(cents: bigint): string {
  const negative = cents < BigInt(0);
  const absolute = negative ? -cents : cents;
  const whole = (absolute / BigInt(100)).toLocaleString("pt-BR");
  const fraction = (absolute % BigInt(100)).toString().padStart(2, "0");

  return `${negative ? "- " : ""}R$ ${whole},${fraction}`;
}
