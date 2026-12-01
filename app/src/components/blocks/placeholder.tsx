import type { Block } from '../../data/types';
import { useT } from '../../i18n';

export function PlaceholderView({ block }: { block: Block }) {
  const t = useT();
  return (
    <div className="dev-note">
      <strong>{block.kind}</strong> — {t('inDevelopment')}
      <div style={{ fontSize: 12, marginTop: 4, opacity: 0.7 }}>{block.library}</div>
    </div>
  );
}
