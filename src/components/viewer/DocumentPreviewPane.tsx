import { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  fetchDocumentDownload,
  fetchDocumentPreview,
  fetchDocumentThumb,
} from '../../api/endpoints/documents';
import { ErrorBanner } from '../ui/StateBlocks';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

interface DocumentPreviewPaneProps {
  documentId: number;
  title: string;
  mimeType: string;
  originalFileName: string | null;
}

type PreviewState =
  | { kind: 'loading' }
  | { kind: 'pdf'; pdfDoc: pdfjsLib.PDFDocumentProxy; numPages: number }
  | { kind: 'image'; objectUrl: string }
  | { kind: 'thumb_fallback'; objectUrl: string; note: string }
  | { kind: 'error'; error: unknown };

export function DocumentPreviewPane({
  documentId,
  title,
  mimeType,
  originalFileName,
}: DocumentPreviewPaneProps) {
  const [state, setState] = useState<PreviewState>({ kind: 'loading' });
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1.1);
  const [downloadingMode, setDownloadingMode] = useState<
    'archived' | 'original' | null
  >(null);
  const [downloadError, setDownloadError] = useState<unknown>(null);
  const [reloadTick, setReloadTick] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    let createdObjectUrl: string | null = null;
    let loadedPdf: pdfjsLib.PDFDocumentProxy | null = null;

    setState({ kind: 'loading' });
    setPageNumber(1);

    async function load() {
      try {
        const { data, blob, contentType } = await fetchDocumentPreview(
          documentId,
          controller.signal,
        );
        if (controller.signal.aborted) return;

        const isPdf =
          contentType.includes('pdf') || mimeType.includes('pdf');
        const isImage = contentType.startsWith('image/');

        if (isPdf) {
          const loadingTask = pdfjsLib.getDocument({ data });
          loadedPdf = await loadingTask.promise;
          if (controller.signal.aborted) {
            await loadedPdf.destroy();
            return;
          }
          setState({
            kind: 'pdf',
            pdfDoc: loadedPdf,
            numPages: loadedPdf.numPages,
          });
          return;
        }

        if (isImage) {
          createdObjectUrl = URL.createObjectURL(blob);
          setState({ kind: 'image', objectUrl: createdObjectUrl });
          return;
        }

        const thumbBlob = await fetchDocumentThumb(
          documentId,
          controller.signal,
        );
        if (controller.signal.aborted) return;
        createdObjectUrl = URL.createObjectURL(thumbBlob);
        setState({
          kind: 'thumb_fallback',
          objectUrl: createdObjectUrl,
          note: `Inline preview is unavailable for ${contentType || mimeType}. Showing generated thumbnail.`,
        });
      } catch (err) {
        if (controller.signal.aborted) return;
        try {
          const thumbBlob = await fetchDocumentThumb(
            documentId,
            controller.signal,
          );
          if (controller.signal.aborted) return;
          createdObjectUrl = URL.createObjectURL(thumbBlob);
          setState({
            kind: 'thumb_fallback',
            objectUrl: createdObjectUrl,
            note: 'Full preview could not be rendered. Showing document thumbnail.',
          });
        } catch {
          if (!controller.signal.aborted) {
            setState({ kind: 'error', error: err });
          }
        }
      }
    }

    void load();

    return () => {
      controller.abort();
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
      if (loadedPdf) {
        void loadedPdf.destroy();
      }
    };
  }, [documentId, mimeType, reloadTick]);

  useEffect(() => {
    if (state.kind !== 'pdf') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;

    async function renderPage() {
      if (state.kind !== 'pdf' || !canvas) return;
      try {
        const page = await state.pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const dpr = window.devicePixelRatio || 1;
        const viewport = page.getViewport({ scale });
        const context = canvas.getContext('2d');
        if (!context) return;

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        context.setTransform(dpr, 0, 0, dpr, 0, 0);
        renderTask = page.render({ canvasContext: context, viewport });
        await renderTask.promise;
      } catch {
        // Ignore cancelled render tasks when rapidly changing zoom/page.
      }
    }

    void renderPage();

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [state, pageNumber, scale]);

  async function handleDownload(original: boolean) {
    setDownloadingMode(original ? 'original' : 'archived');
    setDownloadError(null);
    try {
      const { blob, filename } = await fetchDocumentDownload(
        documentId,
        original,
      );
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download =
        filename ??
        originalFileName ??
        `record-${documentId}${original ? '-original' : ''}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setDownloadError(err);
    } finally {
      setDownloadingMode(null);
    }
  }

  return (
    <section
      aria-label="Document preview"
      className="flex flex-col overflow-hidden rounded border border-border bg-surface-elevated"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface px-3 py-2">
        <div className="flex items-center gap-1.5">
          {state.kind === 'pdf' ? (
            <>
              <button
                type="button"
                aria-label="Previous page"
                disabled={pageNumber <= 1}
                onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-border bg-surface-elevated text-fg hover:bg-bg disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="mono-meta px-2 text-[11px] text-fg">
                Page {pageNumber} / {state.numPages}
              </span>
              <button
                type="button"
                aria-label="Next page"
                disabled={pageNumber >= state.numPages}
                onClick={() =>
                  setPageNumber((p) => Math.min(state.numPages, p + 1))
                }
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-border bg-surface-elevated text-fg hover:bg-bg disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />

              <button
                type="button"
                aria-label="Zoom out"
                onClick={() =>
                  setScale((s) => Math.max(0.6, Number((s - 0.15).toFixed(2))))
                }
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-border bg-surface-elevated text-fg hover:bg-bg"
              >
                <ZoomOut className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="mono-meta min-w-[46px] text-center text-[11px] text-muted">
                {Math.round(scale * 100)}%
              </span>
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() =>
                  setScale((s) => Math.min(2.5, Number((s + 0.15).toFixed(2))))
                }
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-border bg-surface-elevated text-fg hover:bg-bg"
              >
                <ZoomIn className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          ) : (
            <span className="mono-meta inline-flex items-center gap-1.5 px-2 text-[11px] text-muted">
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              {mimeType || 'Document'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={downloadingMode !== null}
            onClick={() => void handleDownload(false)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-sm border border-border bg-surface-elevated px-3 text-xs font-medium text-fg hover:bg-bg disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {downloadingMode === 'archived' ? 'Downloading…' : 'Download PDF'}
            </span>
          </button>
          <button
            type="button"
            disabled={downloadingMode !== null}
            onClick={() => void handleDownload(true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-sm border border-border bg-surface-elevated px-3 text-xs font-medium text-muted hover:bg-bg hover:text-fg disabled:opacity-50"
          >
            <span>
              {downloadingMode === 'original' ? 'Downloading…' : 'Original'}
            </span>
          </button>
        </div>
      </div>

      {downloadError ? (
        <div className="p-3">
          <ErrorBanner error={downloadError} title="Download failed" />
        </div>
      ) : null}

      <div className="flex min-h-[56vh] max-h-[76vh] flex-1 items-start justify-center overflow-auto bg-surface p-4">
        {state.kind === 'loading' ? (
          <div
            role="status"
            aria-label="Loading preview"
            className="h-[52vh] w-full max-w-xl animate-pulse rounded border border-border bg-surface-elevated"
          />
        ) : state.kind === 'error' ? (
          <div className="w-full max-w-lg self-center">
            <ErrorBanner
              error={state.error}
              title="Preview unavailable"
              onRetry={() => setReloadTick((n) => n + 1)}
            />
          </div>
        ) : state.kind === 'pdf' ? (
          <canvas
            ref={canvasRef}
            aria-label={`Preview of ${title}, page ${pageNumber}`}
            className="rounded-sm border border-border bg-white"
          />
        ) : state.kind === 'image' ? (
          <img
            src={state.objectUrl}
            alt={title}
            className="max-h-full rounded-sm border border-border object-contain"
          />
        ) : (
          <div className="flex flex-col items-center gap-4 text-center">
            <img
              src={state.objectUrl}
              alt={`${title} thumbnail`}
              className="max-h-[48vh] rounded-sm border border-border object-contain"
            />
            <p className="max-w-md text-xs text-muted">{state.note}</p>
          </div>
        )}
      </div>
    </section>
  );
}
