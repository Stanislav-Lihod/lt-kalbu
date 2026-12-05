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
  params: { text: string; ru?: string };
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

export interface WordCategory {
  id: string;
  titleLt: string;
  titleRu: string;
  icon: string;
  count: number;
}

export interface WordEntry {
  id: string;

  lessons: string[];
  lt: string;
  tr: string;
  audio?: string;
  category: string;
}

export interface WordsData {
  generatedAt: string;
  categories: WordCategory[];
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

        canvasColor?: string;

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
  cols?: number;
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

export interface DialogueLine {
  speaker: string;
  lt: string;
  ru?: string;
}

export interface DialogueBlock extends BlockBase {
  kind: 'dialogue';
  params: {
    number: number;
    audio?: MediaRef;
    lines: DialogueLine[];
  };
}

export interface MatchBlock extends BlockBase {
  kind: 'match';
  params: {
    pairs: { left: string; right: string | string[] }[];
    options?: string[];
    leftTitle?: string;
    rightTitle?: string;
  };
}

export interface OrderingBlock extends BlockBase {
  kind: 'ordering';
  params: {
    taskDescription?: string;
    items: string[];
    start?: number[];
  };
}

export type FillTableCell = string | { answers: string[] };

export interface FillTableBlock extends BlockBase {
  kind: 'fillTable';
  params: {
    columns: string[];
    rows: FillTableCell[][];
  };
}

export interface TrueFalseBlock extends BlockBase {
  kind: 'trueFalse';
  params: {
    statements: { text: string; correct: boolean }[];
    trueLabel?: string;
    falseLabel?: string;
  };
}

export interface OpenTaskBlock extends BlockBase {
  kind: 'openTask';
  params: {
    task?: string;
    items?: string[];
    placeholder?: string;
    sample?: string | string[];
  };
}

export interface WordChainBlock extends BlockBase {
  kind: 'wordChain';
  params: {
    chain: string;
    words: string[];
    taskDescription?: string;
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
  | DialogueBlock
  | MatchBlock
  | OrderingBlock
  | FillTableBlock
  | TrueFalseBlock
  | OpenTaskBlock
  | WordChainBlock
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

export interface TextParagraph {
  id: string;
  lt: string;
}

export interface TextTopic {
  id: string;
  nr: number;
  titleLt: string;
  titleRu: string;
  paragraphs: TextParagraph[];
}

export interface TextsDictionary {
  exact: Record<string, string>;
  stems: Record<string, string>;
}

export interface TextsData {
  generatedAt: string;
  topics: TextTopic[];
  dictionary: TextsDictionary;
}

export interface PictureVariant {
  label: string | null;
  image: string;
  description: string;
  answer: string;
  translation: string;
  notes: string[];
  questions: string[];
}

export interface PictureTopic {
  id: string;
  nr: number;
  title: string;
  variants: PictureVariant[];
}

export interface PicturesData {
  generatedAt: string;
  topics: PictureTopic[];
}

export interface DictionaryWord {
  lt: string;
  ru: string;
  g?: string;
  f?: string;
}

export interface DictionaryGroup {
  kind: 'group';
  lt: string;
  ru: string;
}

export type DictionaryEntry = DictionaryWord | DictionaryGroup;

export interface DictionarySection {
  id: string;
  nr: number;
  titleLt: string;
  shortRu: string;
  words: DictionaryEntry[];
}

export interface DictionaryTheme {
  id: string;
  nr?: number;
  title: string;
  letter?: string;
  words: DictionaryWord[];
}

export interface DictionaryPart {
  id: string;
  title: string;
  themes: DictionaryTheme[];
}

export interface DictionaryBookMeta {
  id: string;
  nr: number;
  titleRu: string;
  titleLt: string;
  subtitleLt: string;
  year: string;
  wordUnit: string;
  tone: string;
  kind: 'lessons' | 'thematic';
  partCount: number | null;
  themeCount: number | null;
  wordCount: number;
}

export interface DictionaryIndexData {
  generatedAt: string;
  books: DictionaryBookMeta[];
}

export interface DictionaryBookData extends DictionaryBookMeta {
  sections?: DictionarySection[];
  parts?: DictionaryPart[];
}

export interface WritingTask {
  id: string;
  emoji: string;
  titleRu: string;
  topic: string;
  brief: string;
  points: string[];
  modelLt: string;
  modelRu: string;
}

export interface WritingData {
  generatedAt: string;
  starters: Record<string, string>;
  tasks: WritingTask[];
}

export interface SpeakingTopic {
  id: string;
  emoji: string;
  titleRu: string;
  questions: string[];
}

export interface SpeakingQuestion {
  question: string;
  topicId: string;
}

export interface SpeakingData {
  generatedAt: string;
  topics: SpeakingTopic[];
  questions: SpeakingQuestion[];
}

export type BookSupport = 'full' | 'instructions' | 'onDemand' | 'none';

export interface BookBlockMeta {
  ru?: { title?: string; hint?: string };
}

export type BookBlock = Block & BookBlockMeta;

export interface BookChapter {
  index: number;
  title: string;
  titleRu?: string;
  blockCount: number;
  blocks: BookBlock[];
}

export interface BookLesson {
  id: string;
  slug: string;
  number: number;
  title: string;
  subtitle: string;
  support: BookSupport;
  cover?: string;
  language: string;
  chapters: BookChapter[];
}

export interface BookChapterSummary {
  title: string;
  titleRu?: string;
  blockCount: number;
}

export interface BookLessonSummary {
  id: string;
  slug: string;
  number: number;
  title: string;
  subtitle: string;
  support: BookSupport;
  cover?: string;
  status: 'ready' | 'soon';
  chapterCount: number;
  blockCount: number;
  chapters: BookChapterSummary[];
}

export interface BookIndex {
  generatedAt: string;
  source: {
    title: string;
    authors: string;
    publisher: string;
    year: number;
    license: string;
  };
  lessons: BookLessonSummary[];
}
