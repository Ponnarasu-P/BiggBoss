# BiggBoss

BiggBoss is a PDF question-answering workspace. It extracts text page by page, indexes it with Gemini embeddings, and answers questions using retrieved passages with page-level citations.

## Features

- Upload text-based PDF files up to 20 MB.
- Ask questions across the indexed library or scope a question to one PDF.
- Get answers grounded in retrieved passages, with source, page, and relevance details.
- Inspect the extracted passage behind each citation.
- Add or remove PDFs and clear the local library.
- Keep indexed documents and vectors in a local JSON store between server restarts.

## Architecture

```mermaid
flowchart LR
  subgraph Client["Browser · React"]
    Home["Home page"]
    Workspace["PDF library and chat"]
    Citation["Citation inspector"]
    Home --> Workspace
    Workspace --> Citation
  end

  subgraph Server["Node.js · Express"]
    Vite["Vite middleware in development<br/>static dist/ in production"]
    UploadAPI["POST /api/upload"]
    AskAPI["POST /api/ask"]
    LibraryAPI["GET /api/documents<br/>DELETE /api/documents/:id<br/>POST /api/documents/clear"]

    PDF["PDF validation and<br/>page text extraction"]
    Chunks["Overlapping text chunks<br/>with page metadata"]
    EmbedDocs["Generate document embeddings"]
    EmbedQuestion["Generate question embedding"]
    Search["Cosine similarity search<br/>top 6 · minimum score 0.56"]
    Ground["Grounded JSON answer<br/>and cited excerpt indices"]
    Store[("data/knowledge-base.json")]

    UploadAPI --> PDF --> Chunks --> EmbedDocs --> Store
    AskAPI --> EmbedQuestion --> Search
    Store --> Search
    Search --> Ground
    LibraryAPI <--> Store
  end

  Gemini["Google Gemini API<br/>gemini-embedding-2<br/>gemini-4-hydrogen<br/>gemini-3.1-flash-lite fallback"]

  Workspace -->|same-origin API requests| UploadAPI
  Workspace -->|same-origin API requests| AskAPI
  Workspace -->|library operations| LibraryAPI
  EmbedDocs <--> Gemini
  EmbedQuestion <--> Gemini
  Ground <--> Gemini
  Ground -->|answer and page citations| Workspace
```

### Upload flow

The browser sends one PDF as multipart form data under the `pdf` field. The server enforces a 20 MB limit, extracts readable text page by page with `pdfjs-dist`, and splits each page into 750-character chunks with 140 characters of overlap. Gemini generates normalized embeddings in batches, then the document metadata and chunks are persisted locally.

Scanned or image-only PDFs are not OCR-processed and cannot be indexed unless they contain an embedded text layer.

### Question flow

The server embeds the question, searches the local vector store using cosine similarity, and considers up to six chunks scoring at least `0.56`. Gemini receives only those excerpts and must return structured JSON with cited excerpt indices. The server maps valid cited indices back to document names, page numbers, snippets, and relevance scores. If the primary model is unavailable or times out, the server tries the configured fallback model.

## Tech stack

- React 19, TypeScript, Vite 8, and Tailwind CSS 4
- Node.js, Express, and `tsx`
- `pdfjs-dist` for PDF text extraction
- Google GenAI SDK for embeddings and grounded answer generation
- A JSON file on local disk for document and vector persistence

## Requirements

- Node.js with npm
- A Gemini API key with access to the configured embedding and generation models

## Run locally

```powershell
npm install
Copy-Item .env.example .env
```

Set `GEMINI_API_KEY` in `.env`, then start the app:

```powershell
npm run dev
```

Open `http://localhost:3000`. The server loads `.env` on startup, so restart it after changing the key.

`APP_PORT` can be used to select a local port. The server defaults to port `3000` when no applicable port setting is supplied.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes for indexing and AI answers | Server-side Gemini authentication |
| `APP_URL` | Deployment-dependent | Public app URL for hosted environments |
| `APP_PORT` | No | Explicit server port override |
| `PORT`, `NGINX_PORT`, `DEFAULT_APP_PORT` | No | Port selection for proxy/container deployments |

Keep the real `.env` file private. It is ignored by Git; `.env.example` contains placeholders only.

## Available commands

| Command | Description |
| --- | --- |
| `npm run dev` | Run Express with Vite middleware and hot module replacement |
| `npm run build` | Build the frontend into `dist/` |
| `npm run preview` | Preview the Vite production frontend build |
| `npm start` | Start `server.ts` using Node |
| `npm run lint` | Run the TypeScript compiler with `noEmit` |

## API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Backend status, Gemini configuration status, and index counts |
| `GET` | `/api/documents` | List indexed PDFs and total chunk count |
| `POST` | `/api/upload` | Index a PDF sent in multipart field `pdf` |
| `POST` | `/api/ask` | Ask a question with JSON `{ "question": "...", "documentId": "..." }`; `documentId` is optional |
| `DELETE` | `/api/documents/:id` | Remove one PDF and its chunks |
| `POST` | `/api/documents/clear` | Clear the local document index |

## Project layout

```text
src/
  App.tsx                     Application state and API orchestration
  components/                 Home, upload, library, chat, citations, and RAG guide
  index.css                   Tailwind import and application styling
server.ts                     Express API and Vite/production hosting
server/
  services/
    pdfService.ts             PDF validation and page-aware text extraction
    chunkerService.ts         Overlapping page chunks
    embeddingService.ts       Gemini embeddings, batching, and retries
    geminiClient.ts           API client, timeouts, retries, and error formatting
    vectorStore.ts            Cosine search and local JSON persistence
    ragService.ts              Retrieval, grounded generation, fallback, citations
public/
  biggboss-logo.png           Brand logo and favicon
data/
  knowledge-base.json         Runtime index; local and intentionally Git-ignored
```

## Current scope and deployment notes

- The index is a single local JSON file shared by the running server; it is not a per-user or multi-tenant database.
- The app currently supports PDFs with extractable text. It does not ingest websites or other document formats, and it does not perform OCR.
- Chat messages are held in browser memory and are not persisted as conversation history.
- The `data/` directory and `.env` files are excluded from Git so user documents, embeddings, and API keys are not published.
- Add authentication and durable, isolated storage before exposing the service to multiple users.
