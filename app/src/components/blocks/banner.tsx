import type { LucideIcon } from 'lucide-react';
import {
  BookA,
  BookOpen,
  BriefcaseMedical,
  Building2,
  CircleCheckBig,
  CircleHelp,
  ClipboardCheck,
  Coins,
  Compass,
  Coffee,
  Dumbbell,
  Ear,
  GraduationCap,
  House,
  Landmark,
  Lightbulb,
  Mail,
  MessageCircleQuestion,
  Music,
  Phone,
  Route,
  School,
  Stethoscope,
  TrainFront,
  Users,
  UsersRound,
} from 'lucide-react';
import type { BannerBlock } from '../../data/types';

const ICONS: Record<string, LucideIcon> = {
  'clipboard-check': ClipboardCheck,
  ear: Ear,
  'book-open': BookOpen,
  'book-a': BookA,
  lightbulb: Lightbulb,
  dumbbell: Dumbbell,
  'circle-check': CircleCheckBig,
  'message-circle-question': MessageCircleQuestion,
  landmark: Landmark,
  'graduation-cap': GraduationCap,
  music: Music,
  coffee: Coffee,
  school: School,
  users: Users,
  'users-round': UsersRound,
  'building-2': Building2,
  'train-front': TrainFront,
  route: Route,
  compass: Compass,
  stethoscope: Stethoscope,
  phone: Phone,
  'briefcase-medical': BriefcaseMedical,
  mail: Mail,
  house: House,
  coins: Coins,
};

export function BannerView({ block }: { block: BannerBlock }) {
  const { variant, text, icon, color = '#24afe1', number } = block.params;
  const Icon = ICONS[icon ?? ''] ?? CircleHelp;

  if (variant === 'cover') {
    return (
      <div className="lesson-cover" style={{ color }}>
        <span className="lesson-cover__number" style={{ borderColor: color }}>
          {number}
        </span>
        <span className="lesson-cover__title">{text}</span>
      </div>
    );
  }

  if (variant === 'chapter') {
    return (
      <div className="chapter-banner" style={{ backgroundColor: color }}>
        <span className="chapter-banner__badge" aria-hidden="true">
          <Icon size={24} strokeWidth={2} />
        </span>
        <span className="chapter-banner__text">{text}</span>
      </div>
    );
  }

  if (variant === 'pill') {
    return (
      <div className="topic-pill">
        <span className="topic-pill__icon" style={{ backgroundColor: color }} aria-hidden="true">
          <Icon size={24} strokeWidth={2} />
        </span>
        <span className="topic-pill__text" style={{ color }}>
          {text}
        </span>
      </div>
    );
  }

  if (variant === 'section') {
    return (
      <div className={`section-bar${number ? ' section-bar--numbered' : ''}`}>
        {number ? (
          <span className="section-bar__number" style={{ backgroundColor: color }}>
            {number}
          </span>
        ) : null}
        <span className="section-bar__body" style={{ backgroundColor: color }}>
          {text}
        </span>
      </div>
    );
  }

  if (variant === 'label') {
    return (
      <div className="section-label" style={{ color }}>
        {text}
      </div>
    );
  }

  return (
    <div className="dict-banner">
      <span className="dict-banner__icon" aria-hidden="true">
        <Icon size={30} strokeWidth={1.8} />
      </span>
      <span className="dict-banner__text">{text}</span>
    </div>
  );
}
