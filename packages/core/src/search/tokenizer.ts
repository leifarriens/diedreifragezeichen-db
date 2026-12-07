import type { DefaultTokenizer } from "@orama/orama";

import { tokenizer as oramaTokenizer } from "@orama/orama/components";

/**
 * A tokenizer that generates all possible substrings of each token in the title property.
 */
export function createSubstringTokenizer(): DefaultTokenizer {
  const tokenizer = oramaTokenizer.createTokenizer({ language: "german" });
  const tokenize = tokenizer.tokenize;
  tokenizer.tokenize = (raw, language, property, withCache) => {
    const tokens = tokenize(raw, language, property, withCache);
    if (property !== "title") {
      return tokens;
    }

    const suffixes = new Set<string>();
    for (const token of tokens) {
      for (let index = 0; index < token.length; index++) {
        suffixes.add(token.slice(index));
      }
    }
    return [...suffixes];
  };

  return tokenizer;
}
