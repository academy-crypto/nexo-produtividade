Vou aplicar as correções direto nos arquivos extraídos e te devolvo o conteúdo final de cada um pra colares no teu projeto.

**1. `repository.ts` — leitura da categoria****2. `repository.ts` — upsert da categoria****3. Migração nova para a coluna `category`****4. `NotesView.tsx` — abrir em modo leitura por padrão**Boa, mas isso criou um efeito colateral: `handleCreateNote` também chama `handleSelectNote`, e agora uma nota nova em branco abriria em modo leitura mostrando "Sem conteúdo." Isso não faz sentido, nota nova tem que cair direto em edição. Corrijo isso também:**5. `server.ts` — as duas rotas de IA que faltavam**Prontas as quatro correções. Segue o que fazer em cada arquivo, testei com `tsc --noEmit` no sandbox — os erros que aparecem são só porque aqui não tenho o `node_modules` instalado (falta `@types/react`, `@types/node` etc.), nenhum deles aponta pro código que eu mexi. Roda de novo no teu ambiente pra confirmar limpo.

---

### 1. `src/data/repository.ts`

**Local A — leitura das notas (mapeamento vindo do Supabase, perto da linha 278):**

Encontra:
```ts
    const notes: Note[] = (notesData || []).map(n => ({
      id: n.id,
      title: n.title,
      content: n.content,
      linkedTaskId: n.linked_task_id || undefined,
      linkedGoalId: n.linked_goal_id || undefined,
      createdAt: n.created_at || new Date().toISOString(),
      updatedAt: n.updated_at || new Date().toISOString()
    }));
```

Substitui por:
```ts
    const notes: Note[] = (notesData || []).map(n => ({
      id: n.id,
      title: n.title,
      content: n.content,
      linkedTaskId: n.linked_task_id || undefined,
      linkedGoalId: n.linked_goal_id || undefined,
      category: n.category || undefined,
      createdAt: n.created_at || new Date().toISOString(),
      updatedAt: n.updated_at || new Date().toISOString()
    }));
```

**Local B — upsert das notas (perto da linha 602):**

Encontra:
```ts
        return {
          id: n.id,
          user_id: userId,
          title: n.title,
          content: n.content,
          linked_task_id: linkedTaskId,
          linked_goal_id: linkedGoalId,
          created_at: n.createdAt,
          updated_at: new Date().toISOString()
        };
```

Substitui por:
```ts
        return {
          id: n.id,
          user_id: userId,
          title: n.title,
          content: n.content,
          linked_task_id: linkedTaskId,
          linked_goal_id: linkedGoalId,
          category: n.category || null,
          created_at: n.createdAt,
          updated_at: new Date().toISOString()
        };
```

---

### 2. Migração nova — `supabase_migrations/fase_12_1_notes_category.sql`

Cria este arquivo novo com o conteúdo:
```sql
-- Fase 12.1 — Persistência de categoria nas notas.
-- A coluna nunca existiu na tabela; o campo `category` do frontend era
-- descartado a cada sync (não estava no upsert nem na leitura em
-- repository.ts). Esta migração adiciona a coluna que faltava.

ALTER TABLE public.notes
  ADD COLUMN IF NOT EXISTS category text;
```

Lembra do teu próprio padrão: confirma existência da tabela/coluna com `execute_sql` antes de aplicar via MCP do Supabase.

---

### 3. `src/components/NotesView.tsx`

**Local A — `handleSelectNote` (nota existente abre em leitura):**

Encontra:
```ts
    setNoteCategory(note.category || '');
    setIsEditing(true);
    setIsPreviewMode(false);
  };
```

Substitui por:
```ts
    setNoteCategory(note.category || '');
    setIsEditing(true);
    setIsPreviewMode(true);
  };
```

**Local B — `handleCreateNote` (nota nova continua abrindo em edição):**

Encontra:
```ts
    setNotes(prev => [newNote, ...prev]);
    handleSelectNote(newNote);
  };
```

Substitui por:
```ts
    setNotes(prev => [newNote, ...prev]);
    handleSelectNote(newNote);
    // Nota nova não tem nada pra ler ainda — abre direto em edição,
    // diferente de uma nota já existente selecionada na lista.
    setIsPreviewMode(false);
  };
```

---

### 4. `server.ts`

Logo depois do endpoint `/api/ai/summarize` (que termina com `});` perto da linha 1136), adiciona este bloco novo:

```ts
// ---------------------------------------------------------------------------
// Módulo de Notas — Extrair tarefas / Resumir nota.
// NotesView.tsx já chamava estas duas rotas ("Extrair Tarefas" e "Resumir"),
// mas elas nunca existiram no backend — os botões sempre caíam em erro de
// conexão. Endpoints novos, mesmo padrão de callLLM já usado acima.
// ---------------------------------------------------------------------------

interface NoteAIRequestBody {
  text: string;
  provider?: string;
  apiKey?: string;
}

app.post('/api/ai/extract-tasks', async (req, res) => {
  try {
    const { text, provider, apiKey } = req.body as NoteAIRequestBody;
    if (!text?.trim()) {
      return res.status(400).json({ error: 'Text is required.' });
    }

    const prompt = `Analise o texto abaixo e extraia as tarefas acionáveis mencionadas nele.

TEXTO:
"""
${text}
"""

Responda APENAS com JSON válido, sem markdown, no formato:
{"tasks":[{"title":"...","priority":"low|medium|high|critical","dueDate":"YYYY-MM-DD (omitir se não houver data clara)"}]}

Se não houver nenhuma tarefa clara no texto, responda {"tasks":[]}.`;

    const systemPrompt = 'Você é um assistente de produtividade que extrai tarefas acionáveis de textos livres em português. Retorne APENAS JSON válido, sem markdown, sem preâmbulo.';

    const result = await callLLM(prompt, systemPrompt, apiKey, provider);
    const jsonMatch = result.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('Invalid JSON response from LLM');

    const parsed = JSON.parse(jsonMatch[0]);
    res.json({ tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [] });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    console.error('Error extracting tasks from note:', error);
    res.status(500).json({ error: message });
  }
});

app.post('/api/ai/summarize-note', async (req, res) => {
  try {
    const { text, provider, apiKey } = req.body as NoteAIRequestBody;
    if (!text?.trim()) {
      return res.status(400).json({ error: 'Text is required.' });
    }

    const prompt = `Resuma o conteúdo da anotação abaixo em 3 a 5 frases objetivas, em português, capturando os pontos principais. Não invente informação que não esteja no texto.

CONTEÚDO:
"""
${text}
"""`;

    const systemPrompt = 'Você é um assistente que resume anotações pessoais de forma objetiva e fiel ao conteúdo original. Responda apenas com o resumo corrido, sem preâmbulo e sem markdown.';

    const result = await callLLM(prompt, systemPrompt, apiKey, provider);
    res.json({ summary: result.text.trim() });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal Server Error';
    console.error('Error summarizing note:', error);
    res.status(500).json({ error: message });
  }
});
```

Não precisa registar rate limit à parte, essas rotas já caem dentro do prefixo `/api/ai/`, que já tem `aiLimiter` aplicado lá em cima (`app.use('/api/ai/', aiLimiter)`).