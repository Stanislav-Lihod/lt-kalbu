import { useCallback } from 'react';

type Dict = Record<string, string>;

const ru: Dict = {
  course: 'Курс',
  lessons: 'Уроки',
  extras: 'Дополнительно',
  back: 'Назад',
  backToCourse: 'К курсу',
  chapter: 'Глава',
  open: 'Открыть',
  loading: 'Загрузка…',
  error: 'Не удалось загрузить данные',
  notFound: 'Страница не найдена',
  retry: 'Повторить',
  check: 'Проверить',
  showSolution: 'Показать ответ',
  reset: 'Сбросить',
  correct: 'Верно',
  wrong: 'Неверно',
  partially: 'Частично верно',
  correctAnswer: 'Правильный ответ',
  yourAnswer: 'Ваш ответ',
  placeHere: 'Перетащите сюда',
  wordBank: 'Слова',
  tapToPlace: 'Нажмите на элемент, затем на место',
  inDevelopment: 'этот тип задания ещё не перенесён',
  lessonProgress: 'Прогресс',
  score: 'Результат',
  next: 'Далее',
  previous: 'Назад',
  finish: 'Готово',
  of: 'из',
  listen: 'Прослушать',
  speed: 'Скорость',
  selectMore: 'Выберите все подходящие',
  selectOne: 'Выберите один вариант',
  tapWords: 'Нажмите на нужные слова',
  total: 'Всего',
  openLesson: 'Открыть урок',
  moreActions: 'Ещё',

  // главная
  heroTitle: 'Литовский язык A1–A2',
  progressLabel: 'Пройдено уроков: {done} из {total}',
  dictionary: 'Словарь PDF',
  done: 'Просмотрено',
  materials: 'Дополнительные материалы',
  commonDict: 'Литовско-русский словарь (PDF)',
  grammar: 'Грамматические таблицы (PDF)',
  kindCrossword: 'Кроссворд',
  kindFlashcards: 'Флеш-карточки',
  kindFindWords: 'Найди слова',

  // тест
  quizTitle: 'Итоговый тест: тренажёр',
  quizSub:
    '60 вопросов с правильными ответами. Тренировка, экзамен и повтор ошибок — полностью офлайн.',
  quizGo: 'Пройти тест',
  quizStartTitle: 'Итоговый тест курса',
  quizStartLead:
    '60 вопросов по курсу литовского языка A1–A2. Полностью офлайн: данные собраны из курса и проверены.',
  modePractice: 'Тренировка',
  modePracticeHint: 'Сразу показывает правильный ответ',
  modeExam: 'Экзамен',
  modeExamHint: 'Без подсказок, оценка в конце',
  modeMistakes: 'Только ошибки',
  modeMistakesHint: 'Повтор ранее неверных ответов',
  shuffleQ: 'Перемешать вопросы',
  shuffleA: 'Перемешать варианты',
  start: 'Начать',
  quit: 'Прервать',
  question: 'Вопрос',
  correctSoFar: 'Верно',
  resultTitle: 'Результат',
  again: 'Ещё раз',
  retryMistakes: 'Повторить ошибки',
  toStart: 'В начало',
  best: 'Лучший результат',
  attempts: 'Попыток',
  noMistakes: 'Ошибок для повтора пока нет — пройдите тест.',
  weak: 'Пока слабовато — повторите уроки и попробуйте снова.',
  okResult: 'Хорошо! Ещё немного практики — и будет отлично.',
  great: 'Отличный результат!',
  allRight: 'Все ответы верные.',
  mistakesLeft: 'Вопросов для повтора: ',
  resetProgress: 'Сбросить прогресс',
  resetQuiz: 'Сбросить результаты теста',
  resetConfirmCourse: 'Сбросить пройденные уроки и баллы заданий? Результаты теста останутся.',
  resetConfirmQuiz: 'Сбросить лучший результат теста, попытки и список ошибок?',
  savedResult: 'Ваш результат: {score} из {total}',
  resetLesson: 'Сбросить урок',
  resetLessonConfirm:
    'Сбросить прогресс урока «{title}»? Отметка «Просмотрено» и баллы заданий этого урока исчезнут. Результаты теста останутся.',
};

export type TKey = keyof typeof ru;

/** Интерфейс полностью русский: другие языки не поддерживаются. */
export function useT() {
  return useCallback((key: TKey, vars?: Record<string, string | number>): string => {
    let value = ru[key] ?? key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) value = value.replaceAll(`{${k}}`, String(v));
    }
    return value;
  }, []);
}
