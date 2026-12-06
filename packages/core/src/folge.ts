export function formatFolgenSubtitle(number?: null | number) {
  const base = `Die drei ???`;

  if (number) {
    return `${base} Folge: ${String(number)}`;
  }

  return base;
}

export function getReleaseYear(date: string) {
  return Number(date.slice(0, 4));
}

export function isAnniversaryFolge(number: null | number) {
  return number !== null && number >= 100 && number % 25 === 0;
}
