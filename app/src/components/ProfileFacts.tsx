import { User } from 'lucide-react';
import { useT } from '../i18n';
import { profileFields, useProfile } from '../lib/profile';

export function ProfileFacts({ compact = false }: { compact?: boolean }) {
  const t = useT();
  const { profile, setField } = useProfile();

  return (
    <section className={`profile ${compact ? 'profile--compact' : ''}`}>
      <div className="profile__head">
        <h2 className="profile__title">
          <User size={15} />
          {t('profileTitle')}
        </h2>
        <span className="profile__hint">{t('profileHint')}</span>
      </div>
      <div className="profile__grid">
        {profileFields.map((field) => (
          <label key={field.id} className="profile__field">
            <span className="profile__lt">{field.lt}</span>
            <input
              value={profile[field.id] ?? ''}
              onChange={(event) => setField(field.id, event.target.value)}
              placeholder={field.ru}
              autoComplete="off"
              spellCheck={false}
            />
          </label>
        ))}
      </div>
    </section>
  );
}
