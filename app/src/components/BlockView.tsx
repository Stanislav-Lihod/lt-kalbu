import type { Block } from '../data/types';
import { AudioView, ImageView, LinkView, TableView, TextView } from './blocks/basic';
import { BannerView } from './blocks/banner';
import { VocabView } from './blocks/vocab';
import { BlanksView } from './blocks/blanks';
import { ChoiceView } from './blocks/choice';
import { CrosswordView } from './blocks/crossword';
import { DragImageView } from './blocks/dragImage';
import { DragTextView } from './blocks/dragText';
import { DialogueView } from './blocks/dialogue';
import { FillTableView } from './blocks/fillTable';
import { MatchView } from './blocks/match';
import { OpenTaskView } from './blocks/openTask';
import { OrderingView } from './blocks/ordering';
import { TrueFalseView } from './blocks/trueFalse';
import { WordChainView } from './blocks/wordChain';
import { FindWordsView } from './blocks/findWords';
import { FlashcardsView } from './blocks/flashcards';
import { HotspotsView } from './blocks/hotspots';
import { MarkWordsView } from './blocks/markWords';
import { PlaceholderView } from './blocks/placeholder';
import { SingleChoiceSetView } from './blocks/singleChoice';

export function BlockView({ block }: { block: Block }) {
  return renderBlock(block);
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
    case 'dialogue':
      return <DialogueView block={block} />;
    case 'match':
      return <MatchView block={block} />;
    case 'fillTable':
      return <FillTableView block={block} />;
    case 'trueFalse':
      return <TrueFalseView block={block} />;
    case 'openTask':
      return <OpenTaskView block={block} />;
    case 'wordChain':
      return <WordChainView block={block} />;
    case 'ordering':
      return <OrderingView block={block} />;
    default:
      return <PlaceholderView block={block} />;
  }
}
