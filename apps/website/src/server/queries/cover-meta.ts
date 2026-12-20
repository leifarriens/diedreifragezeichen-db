import "server-only";
import generatedAltTexts from "@ddfdb/meta-generation/generated/alt-text.json";
import placeholders from "@ddfdb/meta-generation/generated/cover-placeholders.json";

const altTextByFolgeId = new Map<number, string>(
  generatedAltTexts.map(({ alt, id }) => [id, alt] as const),
);

export function getCoverAltText(folgeId: number): string | undefined {
  return altTextByFolgeId.get(folgeId);
}

const placeholderByFolgeId = new Map(
  placeholders.map(({ dataUrl, id }) => [id, dataUrl] as const),
);

export function getCoverPlaceholder(folgeId: number): string | undefined {
  return placeholderByFolgeId.get(folgeId);
}
