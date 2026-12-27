import { useState, useEffect, useRef, useCallback } from 'react';
import { Header, type AppView } from './components/Header';
import { HomePage } from './components/HomePage';
import { PdfUploadZone } from './components/PdfUploadZone';
import { DocumentLibrary } from './components/DocumentLibrary';
import { ChatWorkspace } from './components/ChatWorkspace';
import { CitationModal } from './components/CitationModal';
import { ArchitectureGuide } from './components/ArchitectureGuide';
import type {
  AskResponse,
  ChatMessage,
  DocumentRecord,
  SourceCitation,
  UploadProgressState,
} from './types';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('home');
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [totalChunks, setTotalChunks] = useState(0);
  const [isLoadingDocs, setIsLoadingDocs] = useState(true);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);

  const [uploadProgress, setUploadProgress] = useState<UploadProgressState | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isAsking, setIsAsking] = useState(false);
  const [activeCitation, setActiveCitation] = useState<SourceCitation | null>(null);
  const [shouldOpenFilePicker, setShouldOpenFilePicker] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const fetchDocuments = useCallback(async () => {
    try {
      const [healthRes, docsRes] = await Promise.all([
        fetch('/api/health', { credentials: 'same-origin', redirect: 'manual' }),
        fetch('/api/documents', { credentials: 'same-origin', redirect: 'manual' }),
      ]);

      if (healthRes.type === 'opaqueredirect' || docsRes.type === 'opaqueredirect') {
        setUploadError(
          'Your preview authentication session expired. Please refresh the page to reconnect.'
        );
        return;
      }

      if (!healthRes.ok) {
        setUploadError(
          `Backend health check failed (HTTP ${healthRes.status}). Please verify the server is running.`
        );
      }

      if (!docsRes.ok) return;
      const data = (await docsRes.json()) as {
        documents: DocumentRecord[];
        totalChunks: number;
      };
      setDocuments(data.documents);
      setTotalChunks(data.totalChunks);
    } catch (err) {
      console.error('Failed to connect to backend:', err);
      setUploadError(
        'Unable to reach the backend service (/api/health). Please verify the server is running.'
      );
    } finally {
      setIsLoadingDocs(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  useEffect(() => {
    if (activeView === 'workspace' && shouldOpenFilePicker && !uploadProgress) {
      fileInputRef.current?.click();
      setShouldOpenFilePicker(false);
    }
  }, [activeView, shouldOpenFilePicker, uploadProgress]);

  const triggerUploadPicker = () => {
    setShouldOpenFilePicker(true);
    setActiveView('workspace');
  };

  const handleFileUpload = async (file: File) => {
    setUploadError(null);
    setUploadSuccess(null);

    if (
      file.type !== 'application/pdf' &&
      !file.name.toLowerCase().endsWith('.pdf')
    ) {
      setUploadError('Please select a valid PDF (.pdf) file.');
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setUploadError('File exceeds the 20 MB maximum upload size.');
      return;
    }

    const formData = new FormData();
    formData.append('pdf', file);

    setUploadProgress({
      phase: 'uploading',
      percent: 35,
      fileName: file.name,
    });

    try {
      const processingTimer = window.setTimeout(() => {
        setUploadProgress((prev) =>
          prev ? { ...prev, phase: 'processing', percent: 100 } : null
        );
      }, 400);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
        credentials: 'same-origin',
        redirect: 'manual',
        signal: AbortSignal.timeout(120_000),
      });

      window.clearTimeout(processingTimer);

      if (response.type === 'opaqueredirect') {
        setUploadError(
          'Your preview authentication session expired. Please refresh the page and try uploading again.'
        );
        return;
      }

      const rawText = await response.text();
      let parsed: {
        document?: DocumentRecord;
        totalChunks?: number;
        error?: string;
      } | null = null;

      try {
        parsed = JSON.parse(rawText) as {
          document?: DocumentRecord;
          totalChunks?: number;
          error?: string;
        };
      } catch {
        parsed = null;
      }

      if (response.ok && parsed?.document) {
        const uploadedDoc = parsed.document;
        setDocuments((prev) => [uploadedDoc, ...prev]);
        if (typeof parsed.totalChunks === 'number') {
          setTotalChunks(parsed.totalChunks);
        } else {
          fetchDocuments();
        }
        setUploadSuccess(
          `Indexed "${uploadedDoc.name}" (${uploadedDoc.totalPages} pages, ${uploadedDoc.chunkCount} chunks).`
        );
        return;
      }

      if (parsed?.error) {
        setUploadError(parsed.error);
        return;
      }

      if (response.status === 413) {
        setUploadError('The uploaded PDF is too large for the server limit (max 20 MB).');
      } else if (response.status === 502 || response.status === 504) {
        setUploadError(
          `Server proxy timed out or was unavailable while processing the PDF (HTTP ${response.status}). Please try again.`
        );
      } else {
        setUploadError(
          `Upload failed (HTTP ${response.status}${response.statusText ? ` ${response.statusText}` : ''}).`
        );
      }
    } catch (err) {
      const isTimeout =
        err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
      const message = isTimeout
        ? 'The upload request timed out. Please try again with a smaller PDF or check your connection.'
        : err instanceof Error
          ? `Could not reach the backend upload service (${err.message}). Please check your connection or refresh the page.`
          : 'Could not reach the backend upload service. Please check your connection or refresh the page.';
      setUploadError(message);
    } finally {
      setUploadProgress(null);
    }
  };

  const handleDeleteDocument = async (docId: string) => {
    setUploadError(null);
    try {
      const response = await fetch(`/api/documents/${encodeURIComponent(docId)}`, {
        method: 'DELETE',
        credentials: 'same-origin',
      });
      const data = (await response.json().catch(() => null)) as {
        documents?: DocumentRecord[];
        totalChunks?: number;
        error?: string;
      } | null;

      if (!response.ok) {
        setUploadError(
          data?.error || `Failed to remove document (HTTP ${response.status}).`
        );
        return;
      }

      setDocuments(data?.documents ?? []);
      setTotalChunks(data?.totalChunks ?? 0);
      if (selectedDocId === docId) {
        setSelectedDocId(null);
      }
      setUploadSuccess(null);
    } catch (err) {
      console.error('Failed to delete document:', err);
      setUploadError(
        err instanceof Error
          ? `Could not remove document (${err.message}).`
          : 'Could not remove document due to a network error.'
      );
    }
  };

  const handleClearAllDocuments = async () => {
    setUploadError(null);
    try {
      const response = await fetch('/api/documents/clear', {
        method: 'POST',
        credentials: 'same-origin',
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!response.ok) {
        setUploadError(
          data?.error || `Failed to clear documents (HTTP ${response.status}).`
        );
        return;
      }

      setDocuments([]);
      setTotalChunks(0);
      setSelectedDocId(null);
      setMessages([]);
      setUploadSuccess(null);
      setUploadError(null);
    } catch (err) {
      console.error('Failed to clear documents:', err);
      setUploadError(
        err instanceof Error
          ? `Could not clear documents (${err.message}).`
          : 'Could not clear documents due to a network error.'
      );
    }
  };

  const selectedDoc = documents.find((d) => d.id === selectedDocId) ?? null;

  const handleAsk = async (question: string) => {
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: question,
      scopedDocName: selectedDoc?.name,
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsAsking(true);

    try {
      const response = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        redirect: 'manual',
        signal: AbortSignal.timeout(60_000),
        body: JSON.stringify({
          question,
          documentId: selectedDocId ?? undefined,
        }),
      });

      if (response.type === 'opaqueredirect') {
        throw new Error(
          'Your preview authentication session expired. Please refresh the page and ask again.'
        );
      }

      const data = (await response.json().catch(() => null)) as
        | (Partial<AskResponse> & { error?: string })
        | null;

      if (!response.ok) {
        throw new Error(
          data?.error || `Failed to generate an answer (HTTP ${response.status}).`
        );
      }

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: data?.answer || 'No answer returned.',
        foundInDocuments: data?.foundInDocuments,
        sources: data?.sources ?? [],
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const isTimeout =
        err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
      const message = isTimeout
        ? 'The question request timed out before the AI service responded. Please try again.'
        : err instanceof Error
          ? err.message
          : 'Unexpected error occurred.';
      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          role: 'assistant',
          content: message,
          isError: true,
        },
      ]);
    } finally {
      setIsAsking(false);
    }
  };

  return (
    <div className="app-shell flex min-h-screen flex-col">
      <Header
        activeView={activeView}
        onChangeView={setActiveView}
        onTriggerUpload={triggerUploadPicker}
        isUploading={Boolean(uploadProgress)}
      />

      <main className="page-container mx-auto w-full max-w-[1440px] flex-1 px-4 pb-12 sm:px-6 lg:px-10">
        {activeView === 'home' ? (
          <HomePage
            documents={documents}
            onOpenWorkspace={() => setActiveView('workspace')}
            onAddSource={triggerUploadPicker}
            onOpenDocument={(documentId) => {
              setSelectedDocId(documentId);
              setActiveView('workspace');
            }}
          />
        ) : activeView === 'workspace' ? (
          <>
            <section className="workbench-section" aria-labelledby="workbench-title">
              <div className="section-heading">
                <div>
                  <div className="eyebrow"><span className="status-dot" /> YOUR READING ROOM</div>
                  <h2 id="workbench-title">Your workspace</h2>
                  <p>Bring your sources together, then ask questions across them.</p>
                </div>
                <div className="workbench-count">
                  <span>{String(documents.length).padStart(2, '0')}</span>
                  <small>PDF SOURCES<br />IN YOUR WORKSPACE</small>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <aside className="flex flex-col gap-5 lg:col-span-4 xl:col-span-3">
                  <PdfUploadZone
                    fileInputRef={fileInputRef}
                    onFileSelected={handleFileUpload}
                    uploadProgress={uploadProgress}
                    error={uploadError}
                    successMessage={uploadSuccess}
                    onDismissFeedback={() => {
                      setUploadError(null);
                      setUploadSuccess(null);
                    }}
                  />

                  <DocumentLibrary
                    documents={documents}
                    totalChunks={totalChunks}
                    selectedDocId={selectedDocId}
                    onSelectDoc={setSelectedDocId}
                    onDeleteDoc={handleDeleteDocument}
                    onClearAll={handleClearAllDocuments}
                    isLoading={isLoadingDocs}
                  />
                </aside>

                <section className="lg:col-span-8 xl:col-span-9">
                  <ChatWorkspace
                    messages={messages}
                    documents={documents}
                    selectedDoc={selectedDoc}
                    isAsking={isAsking}
                    onAsk={handleAsk}
                    onInspectCitation={setActiveCitation}
                    onTriggerUpload={triggerUploadPicker}
                    onClearChat={() => setMessages([])}
                  />
                </section>
              </div>
            </section>

            <footer className="site-footer">
              <div className="footer-brand">
                <img className="footer-logo" src="/biggboss-logo.png" alt="BiggBoss" />
              </div>
              <p>Ask boldly. Follow every answer back to its source.</p>
              <span className="footer-note">SOURCE-GROUNDED READING</span>
            </footer>
          </>
        ) : (
          <ArchitectureGuide
            documents={documents}
            totalChunks={totalChunks}
            onBackToWorkspace={() => setActiveView('workspace')}
          />
        )}
      </main>

      <CitationModal
        citation={activeCitation}
        onClose={() => setActiveCitation(null)}
      />
    </div>
  );
}
