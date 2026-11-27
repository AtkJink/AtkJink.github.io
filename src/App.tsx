import { useCallback, useRef, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { type CategoryId, type HubLink } from './data/hubData';
import { usePinnedLinks } from './hooks/usePinnedLinks';
import { useTheme } from './hooks/useTheme';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { ParticleCanvas } from './components/ParticleCanvas';
import { Toast, type ToastState } from './components/Toast';
import { DirectoryPage } from './pages/DirectoryPage';
import { HubPage } from './pages/HubPage';

function AppShell() {
  const { theme, toggleTheme } = useTheme();
  const { pinnedIds, togglePin, clearPins } = usePinnedLinks();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | CategoryId>('all');
  const [toast, setToast] = useState<ToastState>({ visible: false, message: '', tone: 'cyan' });
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, tone: ToastState['tone'] = 'cyan') => {
    setToast({ visible: true, message, tone });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 2400);
  }, []);

  const handleTogglePin = useCallback(
    (site: HubLink) => {
      const added = togglePin(site.id);
      showToast(
        added ? `Pinned ${site.name} to Quick Launch` : `Removed ${site.name} from Quick Launch`,
        added ? 'amber' : 'cyan'
      );
    },
    [togglePin, showToast]
  );

  const handleClearPins = useCallback(() => {
    clearPins();
    showToast('Cleared all pinned favorites', 'rose');
  }, [clearPins, showToast]);

  const handleCopyUrl = useCallback(
    async (label: string, url: string) => {
      try {
        await navigator.clipboard.writeText(url);
        showToast(`Copied ${label} URL`, 'emerald');
      } catch {
        showToast(`URL: ${url}`, 'cyan');
      }
    },
    [showToast]
  );

  const handleResetFilters = useCallback(() => {
    setSearchQuery('');
    setActiveCategory('all');
  }, []);

  return (
    <div className="relative min-h-screen flex flex-col">
      <ParticleCanvas theme={theme} />

      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
      />

      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Routes>
          <Route
            path="/"
            element={
              <HubPage
                searchQuery={searchQuery}
                activeCategory={activeCategory}
                pinnedIds={pinnedIds}
                onTogglePin={handleTogglePin}
                onClearPins={handleClearPins}
                onResetFilters={handleResetFilters}
                onShowAllTabs={() => setActiveCategory('all')}
              />
            }
          />
          <Route
            path="/directory"
            element={<DirectoryPage searchQuery={searchQuery} onCopyUrl={handleCopyUrl} />}
          />
          <Route
            path="*"
            element={
              <HubPage
                searchQuery={searchQuery}
                activeCategory={activeCategory}
                pinnedIds={pinnedIds}
                onTogglePin={handleTogglePin}
                onClearPins={handleClearPins}
                onResetFilters={handleResetFilters}
                onShowAllTabs={() => setActiveCategory('all')}
              />
            }
          />
        </Routes>
      </main>

      <Footer />
      <Toast toast={toast} />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}
