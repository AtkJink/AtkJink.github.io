import { useCallback, useEffect, useState } from 'react';
import { MicroGridHub } from './components/MicroGridHub';
import type { WorkshopCategoryId } from './data/microGridData';

interface ParsedRoute {
  view: 'main' | 'workshop';
  workshopCategory: WorkshopCategoryId;
}

const VALID_WORKSHOP_CATEGORIES: WorkshopCategoryId[] = ['art', 'wallpapers', 'games', 'mods'];

function parseHashRoute(hash: string): ParsedRoute {
  const clean = hash.replace(/^#\/?/, '').toLowerCase();
  if (clean.startsWith('workshop')) {
    const parts = clean.split('/');
    const maybeCat = parts[1] as WorkshopCategoryId | undefined;
    const workshopCategory =
      maybeCat && VALID_WORKSHOP_CATEGORIES.includes(maybeCat) ? maybeCat : 'art';
    return { view: 'workshop', workshopCategory };
  }
  return { view: 'main', workshopCategory: 'art' };
}

export default function App() {
  const [route, setRoute] = useState<ParsedRoute>(() => parseHashRoute(window.location.hash));

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleNavigate = useCallback((targetHash: string) => {
    const normalized = targetHash.startsWith('#') ? targetHash : `#${targetHash}`;
    if (window.location.hash !== normalized) {
      window.location.hash = normalized;
    } else {
      setRoute(parseHashRoute(normalized));
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#050506] text-neutral-100">
      <MicroGridHub
        view={route.view}
        workshopCategory={route.workshopCategory}
        onNavigate={handleNavigate}
      />
    </div>
  );
}
