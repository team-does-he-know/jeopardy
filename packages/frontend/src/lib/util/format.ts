/** 1200 -> "$1,200", -400 -> "-$400" */
export function money(number: number | null | undefined): string {
  if (number === null || number === undefined || Number.isNaN(number)) {
    return "";
  }

  const localeNumber = Math.abs(number).toLocaleString("en-US");

  return number < 0 ? `-$${localeNumber}` : `$${localeNumber}`;
}
