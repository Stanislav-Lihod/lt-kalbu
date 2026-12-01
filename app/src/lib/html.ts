/**
 * H5P хранит варианты ответов с HTML (`<div>Ne</div>`). Для подписей в
 * интерфейсе нужен чистый текст, иначе на экране видны теги.
 */
const ENTITIES: Record<string, string> = {
  nbsp: ' ',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  '#39': "'",
};

export function htmlToText(html: string | null | undefined): string {
  if (!html) return '';
  const text = html
    .replace(/<[^>]*>/g, ' ')
    .replace(
      /&(nbsp|amp|lt|gt|quot|#39);/gi,
      (match, name: string) => ENTITIES[name.toLowerCase()] ?? match,
    );
  return text.replace(/\s+/g, ' ').trim();
}
