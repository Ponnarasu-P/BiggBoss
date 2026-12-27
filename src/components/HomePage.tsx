import {
  ArrowRight,
  BookOpen,
  FileText,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { DocumentRecord } from '../types';

interface HomePageProps {
  documents: DocumentRecord[];
  onOpenWorkspace: () => void;
  onAddSource: () => void;
  onOpenDocument: (documentId: string) => void;
}

export function HomePage({
  documents,
  onOpenWorkspace,
  onAddSource,
  onOpenDocument,
}: HomePageProps) {
  return (
    <div className="home-page">
      <section className="home-hero" aria-labelledby="home-title">
        <div className="home-copy">
          <div className="home-eyebrow">
            <Sparkles size={14} aria-hidden="true" />
            A READING SPACE BUILT AROUND YOUR SOURCES
          </div>
          <h1 id="home-title">
            Think with
            <br />
            <span>your sources.</span>
          </h1>
          <p className="home-description">
            Bring your PDFs together, ask the questions you care about, and follow
            every answer back to the page it came from.
          </p>
          <div className="home-actions">
            <button type="button" className="home-primary-button" onClick={onOpenWorkspace}>
              Open your workspace
              <ArrowRight size={16} aria-hidden="true" />
            </button>
            <button type="button" className="home-secondary-button" onClick={onAddSource}>
              <Upload size={16} aria-hidden="true" />
              Add a PDF
            </button>
          </div>
          <div className="home-privacy">
            <ShieldCheck size={15} aria-hidden="true" />
            Answers grounded in your documents, with page citations.
          </div>
        </div>

        <div className="home-preview" aria-label="Example of a source-grounded conversation">
          <div className="preview-topbar">
            <span className="preview-mark"><Sparkles size={15} aria-hidden="true" /></span>
            <div>
              <strong>Your sources, in conversation</strong>
              <span>Example workspace</span>
            </div>
            <span className="preview-status">READY</span>
          </div>
          <div className="preview-sources">
            <span className="preview-section-label">SOURCES</span>
            <div className="preview-source-row">
              <span className="preview-file-icon"><FileText size={15} aria-hidden="true" /></span>
              <span>Research paper.pdf</span>
              <span className="preview-pages">18 pages</span>
            </div>
            <div className="preview-source-row">
              <span className="preview-file-icon"><FileText size={15} aria-hidden="true" /></span>
              <span>Project notes.pdf</span>
              <span className="preview-pages">6 pages</span>
            </div>
          </div>
          <div className="preview-chat">
            <span className="preview-section-label">ASK YOUR SOURCES</span>
            <div className="preview-question">What are the main ideas shared across these papers?</div>
            <div className="preview-answer">
              <span className="preview-answer-mark"><MessageSquareText size={15} aria-hidden="true" /></span>
              <div>
                <p>Both sources point to the value of clear, focused questions before starting research.</p>
                <span className="preview-citation"><BookOpen size={12} aria-hidden="true" /> Research paper · Page 4</span>
              </div>
            </div>
          </div>
          <div className="preview-footer">
            <span><span className="preview-live-dot" /> Answers linked to sources</span>
            <span>01 / 03</span>
          </div>
        </div>
      </section>

      <section className="home-how" aria-label="How the workspace works">
        <div className="home-how-heading">
          <span>YOUR READING WORKFLOW</span>
          <h2>From source to understanding.</h2>
        </div>
        <div className="home-steps">
          <article className="home-step">
            <span className="home-step-number">01</span>
            <Upload size={19} aria-hidden="true" />
            <h3>Bring in your sources</h3>
            <p>Upload PDFs and keep the documents you want to explore together.</p>
          </article>
          <article className="home-step">
            <span className="home-step-number">02</span>
            <MessageSquareText size={19} aria-hidden="true" />
            <h3>Ask better questions</h3>
            <p>Chat with your documents and get answers based on their content.</p>
          </article>
          <article className="home-step">
            <span className="home-step-number">03</span>
            <BookOpen size={19} aria-hidden="true" />
            <h3>Verify as you go</h3>
            <p>Open source citations to inspect the supporting page and passage.</p>
          </article>
        </div>
      </section>

      <section className="home-library" aria-labelledby="home-library-title">
        <div>
          <span className="home-library-kicker">PICK UP WHERE YOU LEFT OFF</span>
          <h2 id="home-library-title">Your recent sources</h2>
        </div>
        {documents.length > 0 ? (
          <div className="home-recent-list">
            {documents.slice(0, 3).map((document) => (
              <button
                key={document.id}
                type="button"
                className="home-recent-item"
                onClick={() => onOpenDocument(document.id)}
              >
                <span className="home-recent-icon"><FileText size={17} aria-hidden="true" /></span>
                <span className="home-recent-name">{document.name}</span>
                <span className="home-recent-meta">{document.totalPages} pages</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            ))}
            <button type="button" className="home-library-link" onClick={onOpenWorkspace}>
              View all sources <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="home-empty-library">
            <span className="home-empty-icon"><BookOpen size={19} aria-hidden="true" /></span>
            <div>
              <strong>Your library is ready when you are.</strong>
              <p>Add a PDF to start a source-grounded conversation.</p>
            </div>
            <button type="button" onClick={onAddSource}>
              Add your first PDF <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
