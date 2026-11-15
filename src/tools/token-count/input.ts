// Bound pasted text and Worker message copies, measured in UTF-16 code units.
export const maxInputLength = 1024 * 1024;

export function validateText(input: string) {
  if (input.length > maxInputLength) throw new Error("文本过长，请缩短后重试。");
}
