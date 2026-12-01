import { HashRouter, Route, Routes } from 'react-router-dom';
import { NotFound, Shell } from './components/Shell';
import { ExtraScreen } from './screens/ExtraScreen';
import { LessonScreen } from './screens/LessonScreen';
import { MenuScreen } from './screens/MenuScreen';
import { QuizScreen } from './screens/QuizScreen';
import { WordsScreen } from './screens/WordsScreen';

export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<MenuScreen />} />
          <Route path="words" element={<WordsScreen />} />
          <Route path="words/:lesson" element={<WordsScreen />} />
          <Route path="lesson/:id" element={<LessonScreen />} />
          <Route path="lesson/:id/:chapter" element={<LessonScreen />} />
          <Route path="extra/:slug" element={<ExtraScreen />} />
          <Route path="quiz" element={<QuizScreen />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
