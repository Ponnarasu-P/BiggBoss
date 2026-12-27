import { Upload } from 'lucide-react';

export type AppView = 'home' | 'workspace' | 'architecture';

interface HeaderProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  onTriggerUpload: () => void;
  isUploading: boolean;
}

export function Header({
  activeView,
  onChangeView,
  onTriggerUpload,
  isUploading,
}: HeaderProps) {
  return (
    <header className="site-header">
      <div className="header-inner">
        <button
          type="button"
          onClick={() => onChangeView('home')}
          className="brand-button"
          aria-label="BiggBoss home"
        >
          <img className="brand-logo" src="/biggboss-logo.png" alt="" />
        </button>

        <nav className="primary-nav" aria-label="Primary navigation">
          <button
            type="button"
            onClick={() => onChangeView('home')}
            className={activeView === 'home' ? 'nav-link active' : 'nav-link'}
            aria-current={activeView === 'home' ? 'page' : undefined}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => onChangeView('workspace')}
            className={activeView === 'workspace' ? 'nav-link active' : 'nav-link'}
            aria-current={activeView === 'workspace' ? 'page' : undefined}
          >
            Workspace
          </button>
          <button
            type="button"
            onClick={() => onChangeView('architecture')}
            className={activeView === 'architecture' ? 'nav-link active' : 'nav-link'}
            aria-current={activeView === 'architecture' ? 'page' : undefined}
          >
            How RAG works
          </button>
        </nav>

        <button
          type="button"
          onClick={onTriggerUpload}
          disabled={isUploading}
          className="header-upload"
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          <span>{isUploading ? 'Indexing...' : 'Add a PDF'}</span>
        </button>
      </div>
    </header>
  );
}
