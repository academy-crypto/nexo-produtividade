/**
 * Design System v2.0.0 — Exemplos: Select, Checkbox, Switch, Tabs, Tabela, Diálogo, Tema
 * Copiar para uma rota de demonstração e remover depois.
 */
import { useState, useRef } from 'react';
import { toggleTheme, getTheme, type Theme } from '../index';

export default function OverlaysAndFormsExample() {
  const [tab, setTab] = useState<'hoje' | 'semana' | 'mes'>('hoje');
  const [checked, setChecked] = useState(true);
  const [switchOn, setSwitchOn] = useState(false);
  const [theme, setTheme] = useState<Theme>(getTheme());
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <div className="min-h-screen bg-canvas text-ink font-body p-6 sm:p-10 space-y-10">
      <header className="space-y-2">
        <p className="text-eyebrow">Design System v2.0.0</p>
        <h1 className="text-display-lg">Overlays, formulários e tema</h1>
      </header>

      {/* Escolhas: checkbox, switch, select */}
      <section className="space-y-4">
        <h2 className="text-display-sm">Escolhas</h2>
        <div className="card max-w-md space-y-4">
          <label className="choice">
            <input className="checkbox" type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
            Incluir fins de semana no planejamento
          </label>
          <label className="choice">
            <input className="switch" type="checkbox" role="switch" checked={switchOn} onChange={(e) => setSwitchOn(e.target.checked)} />
            Modo de foco (silenciar notificações)
          </label>
          <div className="field">
            <label className="label" htmlFor="ex-view">Vista padrão</label>
            <select className="select" id="ex-view" defaultValue="semana">
              <option value="hoje">Hoje</option>
              <option value="semana">Semana</option>
              <option value="mes">Mês</option>
            </select>
          </div>
        </div>
      </section>

      {/* Abas */}
      <section className="space-y-4">
        <h2 className="text-display-sm">Abas</h2>
        <div role="tablist" className="tabs">
          {(['hoje', 'semana', 'mes'] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              className="tab"
              onClick={() => setTab(t)}
            >
              {t === 'hoje' ? 'Hoje' : t === 'semana' ? 'Semana' : 'Mês'}
            </button>
          ))}
        </div>
        <div role="tabpanel" className="card text-body-sm text-ink-muted">
          Conteúdo do separador <strong className="text-ink">{tab}</strong>. A aba ativa usa
          {' '}<code className="font-code">aria-selected=&quot;true&quot;</code>; a cor vem do <code className="font-code">.tab</code>.
        </div>
      </section>

      {/* Tabela */}
      <section className="space-y-4">
        <h2 className="text-display-sm">Tabela</h2>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Hábito</th>
                <th>Sequência</th>
                <th className="num">Taxa</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Foco profundo</td>
                <td>14 dias</td>
                <td className="num">92%</td>
              </tr>
              <tr>
                <td>Leitura técnica</td>
                <td>6 dias</td>
                <td className="num">71%</td>
              </tr>
              <tr>
                <td>Exercício matinal</td>
                <td>3 dias</td>
                <td className="num">48%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Diálogo nativo */}
      <section className="space-y-4">
        <h2 className="text-display-sm">Diálogo</h2>
        <button type="button" className="btn btn-md btn-primary" onClick={() => dialog.current?.showModal()}>
          Abrir diálogo
        </button>
        <dialog ref={dialog} className="modal">
          <div className="modal-header">
            <h3 className="text-display-sm">Confirmar alterações</h3>
          </div>
          <div className="modal-body">
            Isto vai recalcular a Revisão Semanal com os dados atuais. O <code className="font-code">.modal</code>
            {' '}usa o elemento <code className="font-code">&lt;dialog&gt;</code> nativo (foco e Esc incluídos).
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => dialog.current?.close()}>
              Cancelar
            </button>
            <button type="button" className="btn btn-sm btn-primary" onClick={() => dialog.current?.close()}>
              Recalcular
            </button>
          </div>
        </dialog>
      </section>

      {/* Tema */}
      <section className="space-y-4">
        <h2 className="text-display-sm">Tema</h2>
        <div className="card max-w-md flex items-center justify-between gap-4">
          <div>
            <p className="text-body-sm weight-medium text-ink-strong">Aparência</p>
            <p className="text-caption">Os tokens mudam sozinhos; <code className="font-code">.dark</code> no <code className="font-code">&lt;html&gt;</code>.</p>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={() => setTheme(toggleTheme())}
          >
            {theme === 'dark' ? ' ☀ Claro' : ' ☾ Escuro'}
          </button>
        </div>
      </section>
    </div>
  );
}
