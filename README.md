# AI Academic Strategist

🧠 Context-Aware Study & Deep Exploration System

---

## 🌐 Live Demo

**Live URL:** https://ai-academic-strategist.vercel.app

> Local dev: http://localhost:3000

---

## 🚀 Vision

Students don't fail because information is unavailable. They fail because information is overwhelming, unstructured, and poorly prioritized.

We are building an AI Academic Strategist — a system that doesn't just answer questions, but understands academic context, guides learning decisions, and optimizes exam preparation.

---

## ✨ Features

### 📚 Study Mode
- Doubt solving with syllabus-aware context
- Concept explanations calibrated to your document uploads
- Smart summaries, flashcard generation, quiz creation
- Weakness tracking — AI adapts based on your learning patterns

### 🌐 DeepExplore Mode
- Full concept breakdown (history, applications, debates)
- Related topics and common confusions
- Research-depth exploration of any subject

### 📋 PYQ Analyzer (Past Year Questions)
- Upload PDF past papers → automatic question extraction
- Topic frequency analysis — see what's asked most
- Marks weightage by unit
- AI-generated model answers for top topics
- Export analysis as structured data

### 🤖 AI Copilot
- Resource discovery (videos, papers, references)
- Project idea generation
- Smart search across your documents

### 🧪 Sandbox
- Guided study session builder with 8 study modes
- Save and reuse favorite prompts
- Mini GPT Lab (experimental)

### 📊 Dashboard
- Learning analytics and progress charts
- Weak area visualization

---

## 🛠️ Tech Stack

- **Frontend:** Next.js 16, React 19, TypeScript, Tailwind CSS v4
- **AI / LLM:** Groq — LLaMA 3.3 70B Versatile
- **Embeddings:** OpenAI text-embedding-ada-002
- **RAG:** Custom in-memory vector store + Supabase pgvector persistence
- **Database:** Supabase (PostgreSQL)
- **PDF Processing:** pdf-parse, pdfjs-dist, mammoth (DOCX)
- **Charts:** Recharts
- **Deployment:** Vercel

---

## Getting Started

1. Clone the repository:
```bash
git clone https://github.com/NinadHirani/ai-academic-strategist.git
cd ai-academic-strategist
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env.local
# Add your API keys (Groq, OpenAI, Supabase, etc.)
```

4. Run the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000)

---

## 📝 Environment Variables

Copy `.env.example` to `.env.local` and fill in your values:

```env
# Groq API (primary LLM)
GROQ_API_KEY=your_groq_api_key

# OpenAI API (for embeddings)
OPENAI_API_KEY=your_openai_api_key

# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Optional: override default model
GROQ_MODEL=llama-3.3-70b-versatile
```

---

## 🗄️ Database Setup

1. Create a Supabase project at https://supabase.com
2. Run the schema SQL:

```bash
# In Supabase SQL editor, run:
cat supabase-schema.sql
```

3. Enable pgvector extension in Supabase:
   - Go to Database → Extensions → enable `vector`

4. Run the RLS fix scripts if you encounter permission errors:
```bash
# Run in Supabase SQL editor:
cat fix-rls.sql
cat fix-chat-rls.sql
```

---

## 🔧 Dev Notes

- **Debug Panel:** Visit `/debug` in development to inspect pipeline health, documents, and vector store
- **Lint:** `npm run lint` (ESLint — exclude `.vercel/` from checks)
- **Type check:** `npx tsc --noEmit`
- **Groq model:** Override via `GROQ_MODEL` env var (default: `llama-3.3-70b-versatile`)

---

## 📄 License

MIT

---

> "Don't just study harder. Study smarter."
