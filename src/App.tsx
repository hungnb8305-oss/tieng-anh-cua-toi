import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { StudyProvider, useStudy } from './context/StudyContext';
import { Layout } from './components/Layout';

const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const VocabStudyPage = lazy(() =>
  import('./pages/VocabStudyPage').then((m) => ({ default: m.VocabStudyPage }))
);
const CustomVocabPage = lazy(() =>
  import('./pages/CustomVocabPage').then((m) => ({ default: m.CustomVocabPage }))
);
const SpeakingPracticePage = lazy(() =>
  import('./pages/SpeakingPracticePage').then((m) => ({
    default: m.SpeakingPracticePage,
  }))
);
const HardWordsPage = lazy(() =>
  import('./pages/HardWordsPage').then((m) => ({ default: m.HardWordsPage }))
);
const PracticeHubPage = lazy(() =>
  import('./pages/PracticeHubPage').then((m) => ({ default: m.PracticeHubPage }))
);
const PartExercisesPage = lazy(() =>
  import('./pages/PartExercisesPage').then((m) => ({ default: m.PartExercisesPage }))
);
const ExerciseRunnerPage = lazy(() =>
  import('./pages/ExerciseRunnerPage').then((m) => ({ default: m.ExerciseRunnerPage }))
);
const MockExamPage = lazy(() =>
  import('./pages/MockExamPage').then((m) => ({ default: m.MockExamPage }))
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);

const PageSpinner: React.FC = () => (
  <div className="py-16 flex items-center justify-center">
    <div className="w-8 h-8 rounded-xl bg-teal-700 text-white text-xs font-bold flex items-center justify-center animate-pulse">
      A2
    </div>
  </div>
);

const AppRoutes: React.FC = () => {
  const { isLoading } = useStudy();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-teal-700 text-white font-bold flex items-center justify-center mx-auto animate-pulse">
            A2
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Đang tải dữ liệu học tập...
          </p>
        </div>
      </div>
    );
  }

  return (
    <Layout>
      <Suspense fallback={<PageSpinner />}>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/vocab" element={<VocabStudyPage />} />
          <Route path="/custom-vocab" element={<CustomVocabPage />} />
          <Route path="/speaking" element={<SpeakingPracticePage />} />
          <Route path="/hard-words" element={<HardWordsPage />} />
          <Route path="/practice" element={<PracticeHubPage />} />
          <Route path="/practice/:partKey" element={<PartExercisesPage />} />
          <Route path="/practice/:partKey/:setId" element={<ExerciseRunnerPage />} />
          <Route path="/mock-exam" element={<MockExamPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Layout>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <StudyProvider>
        <AppRoutes />
      </StudyProvider>
    </BrowserRouter>
  );
};

export default App;
