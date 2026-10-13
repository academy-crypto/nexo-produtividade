/**
 * Design System v2.0.0 — Exemplos: Button, Card, Badge, Input, Alert
 * Copiar para uma rota de demonstração e remover depois.
 */
import { buttonClass, badgeClass, alertClass } from '../index';

export default function ButtonExample() {
  return (
    <div className="min-h-screen bg-canvas text-ink font-body p-6 sm:p-10 space-y-10">
      <header className="space-y-2">
        <p className="text-eyebrow">Design System v2.0.0</p>
        <h1 className="text-display-lg">Botões, cartões, badges, campos e alertas</h1>
      </header>

      {/* Botões — variantes e tamanhos */}
      <section className="space-y-4">
        <h2 className="text-display-sm">Botões</h2>
        <div className="card space-y-4">
          <div className="flex flex-wrap gap-3">
            <button type="button" className={buttonClass('primary', 'md')}>Primário</button>
            <button type="button" className={buttonClass('secondary', 'md')}>Secundário</button>
            <button type="button" className={buttonClass('ghost', 'md')}>Fantasma</button>
            <button type="button" className={buttonClass('danger', 'md')}>Perigoso</button>
            <button type="button" className={buttonClass('link')}>Como ligação</button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className={buttonClass('primary', 'sm')}>Pequeno</button>
            <button type="button" className={buttonClass('primary', 'md')}>Médio</button>
            <button type="button" className={buttonClass('primary', 'lg')}>Grande</button>
            <button type="button" className={buttonClass('primary', 'md', 'w-full sm:w-auto')} disabled>
              Desativado
            </button>
          </div>
        </div>
      </section>

      {/* Cartão */}
      <section className="space-y-4">
        <h2 className="text-display-sm">Cartão</h2>
        <div className="card max-w-md space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-body-lg weight-semibold text-ink-strong">Foco profundo</h3>
            <span className={badgeClass('success', 'badge-dot')}>Concluído</span>
          </div>
          <p className="text-body-sm text-ink-muted">
            Sessão de 90 minutos sem interrupções. O cartão usa <code className="font-code">.card</code>;
            o conteúdo define o seu próprio espaçamento.
          </p>
          <div className="flex justify-end gap-3">
            <button type="button" className={buttonClass('ghost', 'sm')}>Adiar</button>
            <button type="button" className={buttonClass('primary', 'sm')}>Marcar feito</button>
          </div>
        </div>
      </section>

      {/* Badges */}
      <section className="space-y-4">
        <h2 className="text-display-sm">Badges</h2>
        <div className="card flex flex-wrap gap-2">
          <span className={badgeClass('neutral')}>Rascunho</span>
          <span className={badgeClass('primary')}>Em foco</span>
          <span className={badgeClass('success')}>Concluído</span>
          <span className={badgeClass('warning')}>Atrasado</span>
          <span className={badgeClass('error')}>Bloqueado</span>
          <span className={badgeClass('info')}>Sincronizado</span>
          <span className={badgeClass('success', 'badge-caps')}>Caps</span>
        </div>
      </section>

      {/* Campos */}
      <section className="space-y-4">
        <h2 className="text-display-sm">Campos</h2>
        <div className="card max-w-md space-y-5">
          <div className="field">
            <label className="label" htmlFor="ex-title">Título da tarefa</label>
            <input className="input" id="ex-title" type="text" placeholder="Ex.: Revisar metas trimestrais" />
            <p className="help-text">Aparece no Kanban e na Revisão Semanal.</p>
          </div>
          <div className="field">
            <label className="label" htmlFor="ex-notes">Notas</label>
            <textarea className="textarea" id="ex-notes" rows={3} placeholder="Contexto, critérios…" />
          </div>
          <div className="field">
            <label className="label" htmlFor="ex-prio">Prioridade</label>
            <select className="select" id="ex-prio">
              <option>Baixa</option>
              <option>Média</option>
              <option>Alta</option>
            </select>
          </div>
          <div className="field">
            <label className="label" htmlFor="ex-invalid">Campo com erro</label>
            <input className="input" id="ex-invalid" type="email" aria-invalid="true" aria-describedby="ex-invalid-err" defaultValue="nao-e-um-email" />
            <p className="field-error" id="ex-invalid-err">Introduz um endereço de email válido.</p>
          </div>
        </div>
      </section>

      {/* Alertas */}
      <section className="space-y-4">
        <h2 className="text-display-sm">Alertas</h2>
        <div className="space-y-3">
          <div className={alertClass('info')} role="status">
            <span className="alert-title">Sincronizado</span>
            O Google Calendar está ligado; as tarefas com data aparecem lá.
          </div>
          <div className={alertClass('success')} role="status">
            <span className="alert-title">Semana concluída</span>
            18 de 20 tarefas de alta prioridade entregues.
          </div>
          <div className={alertClass('warning')} role="alert">
            <span className="alert-title">Quase no limite</span>
            Restam 2 dias para fechares a meta trimestral.
          </div>
          <div className={alertClass('error')} role="alert">
            <span className="alert-title">Falha na sincronização</span>
            Não foi possível ligar ao Supabase. Verifica a ligação.
          </div>
        </div>
      </section>
    </div>
  );
}
