const BYTE_UNITS = ["B", "KB", "MB", "GB"] as const;

/** 1536 -> "1.5 KB", 512 -> "512 B" */
export function bytes(count: number): string {
  let unitIndex = 0;
  let value = count;

  while (value >= 1024 && unitIndex < BYTE_UNITS.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  const formattedValue =
    unitIndex === 0 ? value.toFixed(0) : value.toFixed(1);

  return `${formattedValue} ${BYTE_UNITS[unitIndex]}`;
}

/** 1200 -> "$1,200", -400 -> "-$400" */
export function money(number: number | null | undefined): string {
  if (number === null || number === undefined || Number.isNaN(number)) {
    return "";
  }

  const localeNumber = Math.abs(number).toLocaleString("en-US");

  return number < 0 ? `-$${localeNumber}` : `$${localeNumber}`;
}
