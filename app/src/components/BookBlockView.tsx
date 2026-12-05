import type { BookBlock } from '../data/types';
import { useRu } from '../lib/ruMode';
import { BlockView } from './BlockView';

export function BookBlockView({ block }: { block: BookBlock }) {
  const { showRu, showTasks } = useRu();
  return (
    <>
      {showTasks && block.ru?.title ? <p className="book-task-ru">{block.ru.title}</p> : null}
      {showRu && block.ru?.hint ? <p className="book-hint-ru">{block.ru.hint}</p> : null}
      <BlockView block={block} />
    </>
  );
}
