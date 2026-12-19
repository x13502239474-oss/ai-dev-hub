import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from '@/stores/AppContext';
import { HomePage } from '@/pages/HomePage';
import { HotDiscussionsPage } from '@/pages/HotDiscussionsPage';
import { PostDetailPage } from '@/pages/PostDetailPage';
import { ToolsPage } from '@/pages/ToolsPage';
import { ModelsPage } from '@/pages/ModelsPage';
import { PracticePage } from '@/pages/PracticePage';
import { ProjectsPage } from '@/pages/ProjectsPage';
import { DigestPage } from '@/pages/DigestPage';
import { CommunitiesPage } from '@/pages/CommunitiesPage';
import { SearchPage } from '@/pages/SearchPage';
import { BookmarksPage } from '@/pages/BookmarksPage';
import { HistoryPage, ReadLaterPage } from '@/pages/ReadLaterAndHistoryPages';
import { FollowsPage } from '@/pages/FollowsPage';
import { SourcesStatusPage } from '@/pages/SourcesStatusPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { AboutPage, MeHubPage } from '@/pages/AboutAndMePages';

export const App: React.FC = () => {
  return (
    <AppProvider>
      {/* HashRouter guarantees zero 404 errors on GitHub Pages subpath refresh */}
      <HashRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/latest" element={<HomePage forcedTab="latest" />} />
          <Route path="/hot" element={<HotDiscussionsPage />} />
          <Route path="/featured" element={<HomePage forcedTab="featured" />} />
          <Route path="/following" element={<HomePage forcedTab="following" />} />

          <Route path="/tools" element={<ToolsPage />} />
          <Route path="/tools/:toolId" element={<ToolsPage />} />

          <Route path="/models" element={<ModelsPage />} />
          <Route path="/models/:modelId" element={<ModelsPage />} />

          <Route path="/practice" element={<PracticePage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/digest" element={<DigestPage />} />
          <Route path="/communities" element={<CommunitiesPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/post/:id" element={<PostDetailPage />} />

          <Route path="/bookmarks" element={<BookmarksPage />} />
          <Route path="/read-later" element={<ReadLaterPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/follows" element={<FollowsPage />} />
          <Route path="/sources-status" element={<SourcesStatusPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/me" element={<MeHubPage />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </AppProvider>
  );
};

export default App;
