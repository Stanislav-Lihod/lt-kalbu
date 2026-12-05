import { HashRouter, Route, Routes } from 'react-router-dom';
import { NotFound, Shell } from './components/Shell';
import { BookLessonScreen } from './screens/BookLessonScreen';
import { BookScreen } from './screens/BookScreen';
import { ExtraScreen } from './screens/ExtraScreen';
import { DictionaryScreen } from './screens/DictionaryScreen';
import { LessonScreen } from './screens/LessonScreen';
import { MenuScreen } from './screens/MenuScreen';
import { MatchScreen } from './screens/MatchScreen';
import { PicturesScreen } from './screens/PicturesScreen';
import { QuizScreen } from './screens/QuizScreen';
import { SpeakingScreen } from './screens/SpeakingScreen';
import { SpellingScreen } from './screens/SpellingScreen';
import { TextsScreen } from './screens/TextsScreen';
import { WordsScreen } from './screens/WordsScreen';
import { WritingScreen } from './screens/WritingScreen';

export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<MenuScreen />} />
          <Route path="words" element={<WordsScreen />} />
          <Route path="words/category/:category" element={<WordsScreen />} />
          <Route path="words/:lesson" element={<WordsScreen />} />
          <Route path="texts" element={<TextsScreen />} />
          <Route path="texts/:topic" element={<TextsScreen />} />
          <Route path="pictures" element={<PicturesScreen />} />
          <Route path="pictures/:topic" element={<PicturesScreen />} />
          <Route path="dictionary" element={<DictionaryScreen />} />
          <Route path="dictionary/:bookId" element={<DictionaryScreen />} />
          <Route path="dictionary/:bookId/:partId" element={<DictionaryScreen />} />
          <Route path="dictionary/:bookId/:partId/:themeId" element={<DictionaryScreen />} />
          <Route path="match" element={<MatchScreen />} />
          <Route path="spelling" element={<SpellingScreen />} />
          <Route path="writing" element={<WritingScreen />} />
          <Route path="speaking" element={<SpeakingScreen />} />
          <Route path="lesson/:id" element={<LessonScreen />} />
          <Route path="lesson/:id/:chapter" element={<LessonScreen />} />
          <Route path="book" element={<BookScreen />} />
          <Route path="book/:id" element={<BookLessonScreen />} />
          <Route path="book/:id/:chapter" element={<BookLessonScreen />} />
          <Route path="extra/:slug" element={<ExtraScreen />} />
          <Route path="quiz" element={<QuizScreen />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
