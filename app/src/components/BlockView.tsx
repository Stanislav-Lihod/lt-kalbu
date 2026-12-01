import type { Block } from '../data/types';
import { useT } from '../i18n';
import { useProgress } from '../store/progress';
import { AudioView, ImageView, LinkView, TableView, TextView } from './blocks/basic';
import { BannerView } from './blocks/banner';
import { VocabView } from './blocks/vocab';
import { BlanksView } from './blocks/blanks';
import { ChoiceView } from './blocks/choice';
import { CrosswordView } from './blocks/crossword';
import { DragImageView } from './blocks/dragImage';
import { DragTextView } from './blocks/dragText';
import { FindWordsView } from './blocks/findWords';
import { FlashcardsView } from './blocks/flashcards';
import { HotspotsView } from './blocks/hotspots';
import { MarkWordsView } from './blocks/markWords';
import { PlaceholderView } from './blocks/placeholder';
import { SingleChoiceSetView } from './blocks/singleChoice';

/** Задания, которые сохраняют балл в `progress.results`. */
const GRADED = new Set<Block['kind']>([
  'blanks',
  'choice',
  'singleChoiceSet',
  'dragText',
  'dragImage',
  'markWords',
  'crossword',
  'flashcards',
  'findWords',
]);

export function BlockView({ block }: { block: Block }) {
  const t = useT();
  const saved = useProgress((s) => s.results[block.id]);

  return (
    <>
      {renderBlock(block)}
      {GRADED.has(block.kind) && saved && (
        <p className="block__saved">
          {t('savedResult', { score: saved.score, total: saved.total })}
        </p>
      )}
    </>
  );
}

function renderBlock(block: Block) {
  switch (block.kind) {
    case 'banner':
      return <BannerView block={block} />;
    case 'vocab':
      return <VocabView block={block} />;
    case 'text':
      return <TextView block={block} />;
    case 'image':
      return <ImageView block={block} />;
    case 'audio':
      return <AudioView block={block} />;
    case 'table':
      return <TableView block={block} />;
    case 'link':
      return <LinkView block={block} />;
    case 'blanks':
      return <BlanksView block={block} />;
    case 'choice':
      return <ChoiceView block={block} />;
    case 'singleChoiceSet':
      return <SingleChoiceSetView block={block} />;
    case 'dragImage':
      return <DragImageView block={block} />;
    case 'dragText':
      return <DragTextView block={block} />;
    case 'hotspots':
      return <HotspotsView block={block} />;
    case 'markWords':
      return <MarkWordsView block={block} />;
    case 'crossword':
      return <CrosswordView block={block} />;
    case 'findWords':
      return <FindWordsView block={block} />;
    case 'flashcards':
      return <FlashcardsView block={block} />;
    default:
      return <PlaceholderView block={block} />;
  }
}
