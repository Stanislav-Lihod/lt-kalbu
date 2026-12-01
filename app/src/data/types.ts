/** Types des données générées par scripts/convert.mjs (data/course/*.json). */

/** Référence de fichier H5P, réécrite par le convertisseur vers /media/<hash>.<ext>. */
export interface MediaRef {
  path: string;
  mime: string;
  originalPath?: string;
  alt?: string;
  width?: number;
  height?: number;
  copyright?: { license?: string; title?: string };
}

export interface AnswerOption {
  text: string;
  correct?: boolean;
  tipsAndFeedback?: { tip?: string; chosenFeedback?: string; notChosenFeedback?: string };
}

export interface Behaviour {
  enableRetry?: boolean;
  enableSolutionsButton?: boolean;
  enableCheckButton?: boolean;
  autoCheck?: boolean;
  caseSensitive?: boolean;
  instantFeedback?: boolean;
  multiple?: boolean;
}

interface BlockBase {
  id: string;
  library: string;
  title: string;
}

export interface TextBlock extends BlockBase {
  kind: 'text';
  params: { text: string };
}

export interface ImageBlock extends BlockBase {
  kind: 'image';
  params: { file?: MediaRef; alt?: string; decorative?: boolean };
}

export interface AudioBlock extends BlockBase {
  kind: 'audio';
  params: { files?: MediaRef[]; playerMode?: string };
}

export interface TableBlock extends BlockBase {
  kind: 'table';
  params: { text: string };
}

export interface LinkBlock extends BlockBase {
  kind: 'link';
  params: { title: string; linkWidget?: { url?: string; protocol?: string } };
}

export interface BannerBlock extends BlockBase {
  kind: 'banner';
  params: {
    variant: 'chapter' | 'dictionary' | 'cover' | 'pill' | 'section' | 'label';
    text: string;
    icon?: string;
    color?: string;
    number?: number;
  };
}

export interface VocabRow {
  lt: string;
  tr: string;
  audio?: string;
}

export interface VocabBlock extends BlockBase {
  kind: 'vocab';
  params: {
    title: string;
    titleTr: string;
    rows: VocabRow[];
  };
}

/** Слово для карточек: пара литовский ↔ русский из блоков `vocab`. */
export interface WordEntry {
  id: string;
  /** Уроки, в которых встречается пара (может быть несколько). */
  lessons: string[];
  lt: string;
  tr: string;
  audio?: string;
}

export interface WordsData {
  generatedAt: string;
  words: WordEntry[];
}

export interface BlanksBlock extends BlockBase {
  kind: 'blanks';
  params: {
    text?: string;
    questions?: (string | { text: string; settings?: unknown })[];
    behaviour?: Behaviour;
    checkAnswer?: string;
    tryAgain?: string;
    showSolutions?: string;
    solutionLabel?: string;
  };
}

export interface ChoiceBlock extends BlockBase {
  kind: 'choice';
  params: {
    question: string;
    answers: AnswerOption[];
    behaviour?: Behaviour;
  };
}

export interface SingleChoiceSetBlock extends BlockBase {
  kind: 'singleChoiceSet';
  params: {
    choices: { subContentId?: string; question: string; answers: string[] }[];
    behaviour?: { autoContinue?: boolean; enableRetry?: boolean; enableSolutionsButton?: boolean };
  };
}

export interface DragTextBlock extends BlockBase {
  kind: 'dragText';
  params: {
    textField: string;
    taskDescription?: string;
    behaviour?: Behaviour;
    checkAnswer?: string;
    tryAgain?: string;
    showSolution?: string;
    correctText?: string;
    incorrectText?: string;
  };
}

export interface DragElement {
  x: number;
  y: number;
  width: number;
  height: number;
  dropZones?: string[];
  multiple?: boolean;
  backgroundOpacity?: number;
  type: {
    library: string;
    params: { text?: string; file?: MediaRef; alt?: string };
  };
}

export interface DropZone {
  x: number;
  y: number;
  width: number;
  height: number;
  label?: string;
  showLabel?: boolean;
  backgroundOpacity?: number;
  single?: boolean;
  correctElements?: string[];
  tipsAndFeedback?: { tip?: string; feedbackOnCorrect?: string; feedbackOnWrong?: string };
}

export interface DragImageBlock extends BlockBase {
  kind: 'dragImage';
  params: {
    question: {
      settings: {
        size: { width: number; height: number };
        background?: MediaRef;
        /** Цвет пустого поля, если фон-картинка убрана. */
        canvasColor?: string;
        /** Подписи колонок вместо украинских, вшитых в фон. */
        labelColor?: string;
        labels?: { x: number; y: number; text: string; bold?: boolean }[];
      };
      task: { elements: DragElement[]; dropZones: DropZone[] };
    };
    behaviour?: Behaviour;
    scoreShow?: string;
    tryAgain?: string;
  };
}

export interface Hotspot {
  position: { x: number; y: number };
  header?: string;
  content: {
    library: string;
    params: {
      text?: string;
      file?: MediaRef;
      files?: MediaRef[];
      playerMode?: string;
    };
  }[];
}

export interface HotspotsBlock extends BlockBase {
  kind: 'hotspots';
  params: {
    image?: MediaRef;
    hotspots: Hotspot[];
    icon?: string;
    color?: string;
    iconType?: string;
    /** Задание, которое было вшито в картинку-полосу. */
    question?: string;
  };
}

export interface MarkWordsBlock extends BlockBase {
  kind: 'markWords';
  params: {
    textField: string;
    taskDescription?: string;
    behaviour?: Behaviour;
  };
}

export interface CrosswordEntry {
  answer: string;
  dir: 'across' | 'down';
  row: number;
  col: number;
  clue: string;
  number: number;
}

export interface CrosswordGenerated {
  width: number;
  height: number;
  grid: (string | null)[][];
  entries: CrosswordEntry[];
  unplaced: { clue: string; answer: string }[];
}

export interface CrosswordBlock extends BlockBase {
  kind: 'crossword';
  params: {
    words: { clue: string; answer: string; orientation: string }[];
    taskDescription?: string;
    behaviour?: Behaviour;
  };
  generated?: CrosswordGenerated;
}

export interface FindWordsGenerated {
  size: number;
  grid: string[][];
  words: string[];
  wordList: string[];
}

export interface FindWordsBlock extends BlockBase {
  kind: 'findWords';
  params: {
    wordList: string;
    taskDescription?: string;
    behaviour?: { orientations?: Record<string, boolean>; fillPool?: string };
  };
  generated?: FindWordsGenerated;
}

export interface FlashcardsBlock extends BlockBase {
  kind: 'flashcards';
  params: {
    cards: { image?: MediaRef; text?: string; tip?: string; answer: string }[];
    description?: string;
    caseSensitive?: boolean;
    randomCards?: boolean;
    progressText?: string;
  };
}

export interface UnknownBlock extends BlockBase {
  kind: 'unknown';
  params: Record<string, unknown>;
}

export type Block =
  | TextBlock
  | ImageBlock
  | AudioBlock
  | TableBlock
  | LinkBlock
  | BannerBlock
  | VocabBlock
  | BlanksBlock
  | ChoiceBlock
  | SingleChoiceSetBlock
  | DragTextBlock
  | DragImageBlock
  | HotspotsBlock
  | MarkWordsBlock
  | CrosswordBlock
  | FindWordsBlock
  | FlashcardsBlock
  | UnknownBlock;

export interface Chapter {
  index: number;
  title: string;
  blockCount: number;
  blocks: Block[];
}

export interface Lesson {
  id: string;
  slug: string;
  title: string;
  language: string;
  chapters: Chapter[];
}

export interface LessonSummary {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  extras: string[];
  dict: string;
  blockCount: number;
  chapters: { title: string; blockCount: number }[];
}

export interface ExtraSummary {
  slug: string;
  title: string;
  kind: string;
  library: string;
}

export interface CourseIndex {
  generatedAt: string;
  source: { course: string; title: string; license: string };
  lessons: LessonSummary[];
  extras: ExtraSummary[];
  totals: {
    lessons: number;
    chapters: number;
    blocks: number;
    byKind: Record<string, number>;
    media: number;
    mediaRefs: number;
    mediaBytes: number;
    mediaMissing: number;
    unknownLibraries: string[];
  };
}

/** Bloc autonome (data/course/extra-*.json). */
export interface ExtraContent {
  slug: string;
  title: string;
  kind: Block['kind'];
  library: string;
  params: Record<string, unknown>;
  generated?: unknown;
}

export interface QuizOption {
  value: string;
  label: string;
  correct: boolean;
}

export interface QuizQuestion {
  qid: number;
  slot: number;
  number: number;
  type: string;
  maxmark: number;
  status: string;
  mark: string;
  text: string;
  options: QuizOption[];
  correctIndex: number;
  answer: string;
  rightAnswer: string;
  feedback: string;
}

export interface QuizData {
  meta: Record<string, unknown>;
  questions: QuizQuestion[];
}
