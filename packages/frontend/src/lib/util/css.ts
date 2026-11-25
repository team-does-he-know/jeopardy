const DURATION_PATTERN = /^([+-]?\d*\.?\d+)(ms|s)$/;

function parseCSSDuration(value: string): number {
  const trimmed = value.trim();
  const match = DURATION_PATTERN.exec(trimmed);

  if (!match) {
    throw new Error(
      `bad argument #0 to 'parseCSSDuration' (invalid CSS duration '${trimmed}')`,
    );
  }

  const amount = Number(match[1]);
  const unit = match[2];

  return unit === "s" ? amount * 1000 : amount;
}

export function getCSSDuration(
  propertyName: `--${string}`,
  element: Element = document.documentElement,
): number {
  const rawValue = getComputedStyle(element).getPropertyValue(propertyName);

  return parseCSSDuration(rawValue);
}
