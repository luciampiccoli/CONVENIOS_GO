import React, { useMemo, useState } from 'react';
import {
  Bell,
  Building2,
  Calculator,
  Check,
  ChevronRight,
  ClipboardCheck,
  FileDiff,
  FileSpreadsheet,
  FileText,
  GitBranch,
  Home,
  LayoutGrid,
  Menu,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  TrendingUp,
  AlertTriangle,
  Wand2,
  X,
} from 'lucide-react';
import { ROLES } from '../../data/seedData';
import { useAppStore } from '../../store/useAppStore';
import type { ScreenId } from '../../types/domain';
import { normalizeText } from '../../utils/formatters';
import { GrupoOronoLogo } from '../ui/Primitives';

interface NavGroup {
  title: string;
  items: { id: ScreenId; code: string; label: string; icon: React.ComponentType<{ className?: string }> }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Inicio',
    items: [{ id: 'P-01', code: 'P-01', label: 'Bandeja de tareas', icon: Home }],
  },
  {
    title: 'Instituciones',
    items: [
      { id: 'P-07', code: 'P-07', label: 'Asistente de homologación', icon: Wand2 },
      { id: 'P-08', code: 'P-08', label: 'Matriz MS y BC', icon: LayoutGrid },
      { id: 'P-03', code: 'P-03', label: 'Matriz financiadores', icon: Building2 },
      { id: 'P-09', code: 'P-09', label: 'Códigos sin homologar', icon: AlertTriangle },
      { id: 'P-10', code: 'P-10', label: 'Avance por fases', icon: ClipboardCheck },
      { id: 'P-05', code: 'P-05', label: 'Solicitudes de alta', icon: FileText },
    ],
  },
  {
    title: 'Convenios',
    items: [
      { id: 'P-02', code: 'P-02', label: 'Ficha de financiador', icon: Building2 },
      { id: 'P-04', code: 'P-04', label: 'Nomencladores', icon: FileDiff },
      { id: 'P-06', code: 'P-06', label: 'Ficha Medical Service', icon: FileSpreadsheet },
      { id: 'P-11', code: 'P-11', label: 'Excepciones y reglas', icon: GitBranch },
      { id: 'P-12', code: 'P-12', label: 'Actualización aranceles', icon: TrendingUp },
      { id: 'P-13', code: 'P-13', label: 'Simulador facturación', icon: Calculator },
      { id: 'P-15', code: 'P-15', label: 'Novedades', icon: Bell },
    ],
  },
  {
    title: 'Integración',
    items: [{ id: 'P-14', code: 'P-14', label: 'Monitor multi-HIS', icon: RefreshCw }],
  },
  {
    title: 'Sistema',
    items: [
      { id: 'CONFIG', code: 'CFG', label: 'Configuración', icon: Settings },
      { id: 'SECURITY', code: 'SEG', label: 'Seguridad y auditoría', icon: ShieldCheck },
    ],
  },
];

const BREADCRUMBS: Record<ScreenId, string[]> = {
  'P-01': ['Inicio', 'Bandeja de tareas'],
  'P-02': ['Convenios', 'Maestros', 'Financiadores'],
  'P-03': ['Instituciones', 'Financiadores', 'Matriz de homologaciones'],
  'P-04': ['Convenios', 'Maestros', 'Nomencladores'],
  'P-05': ['Instituciones', 'Medical Services', 'Solicitudes'],
  'P-06': ['Convenios', 'Maestros', 'Medical Services'],
  'P-07': ['Instituciones', 'Asistente de homologación'],
  'P-08': ['Instituciones', 'Medical Services', 'Matriz de homologaciones'],
  'P-09': ['Instituciones', 'Medical Services', 'Códigos sin homologar'],
  'P-10': ['Instituciones', 'Medical Services', 'Avance homologaciones'],
  'P-11': ['Convenios', 'Facturación', 'Excepciones'],
  'P-12': ['Convenios', 'Aranceles', 'Actualización masiva'],
  'P-13': ['Convenios', 'Facturación', 'Simulador'],
  'P-14': ['Integración', 'Monitor multi-HIS'],
  'P-15': ['Convenios', 'Novedades'],
  CONFIG: ['Configuración', 'Catálogos y umbrales'],
  SECURITY: ['Seguridad', 'Roles RBAC y auditoría'],
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const { state, activeRole, setRole, navigate, resetDemo, toasts, dismissToast } = useAppStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const searchResults = useMemo(() => {
    const q = normalizeText(searchQuery);
    if (q.length < 2) return [];
    const results: { type: string; label: string; sub: string; onSelect: () => void }[] = [];

    state.medicalServices.forEach((ms) => {
      if (normalizeText(`${ms.codigo} ${ms.nombre} ${ms.abreviatura} ${ms.categoria}`).includes(q)) {
        results.push({
          type: 'Medical Service',
          label: `${ms.codigo} · ${ms.nombre}`,
          sub: ms.categoria,
          onSelect: () => {
            navigate('P-06', { msId: ms.id });
            setSearchQuery('');
            setSearchFocused(false);
          },
        });
      }
    });

    state.financiadores.forEach((f) => {
      if (normalizeText(`${f.codigoInterno} ${f.denominacionComercial} ${f.razonSocial} ${f.cuit}`).includes(q)) {
        results.push({
          type: 'Financiador',
          label: `${f.codigoInterno} · ${f.denominacionComercial}`,
          sub: `CUIT ${f.cuit}`,
          onSelect: () => {
            navigate('P-02', { financiadorId: f.id });
            setSearchQuery('');
            setSearchFocused(false);
          },
        });
      }
    });

    state.unmappedCodes.forEach((uc) => {
      if (normalizeText(`${uc.codigoInterno} ${uc.descripcionInterna}`).includes(q)) {
        results.push({
          type: 'Código local',
          label: `${uc.codigoInterno} · ${uc.descripcionInterna}`,
          sub: uc.estadoGestion,
          onSelect: () => {
            navigate('P-09');
            setSearchQuery('');
            setSearchFocused(false);
          },
        });
      }
    });

    return results.slice(0, 7);
  }, [searchQuery, state.medicalServices, state.financiadores, state.unmappedCodes, navigate]);

  const crumbs = BREADCRUMBS[state.activeScreen] || ['Inicio'];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-[#dce3e6]">
      <div className="h-14 px-4 flex items-center justify-between border-b border-[#e8eef1] shrink-0">
        <button
          type="button"
          onClick={() => {
            navigate('P-01');
            setSidebarOpen(false);
          }}
          className="cursor-pointer"
        >
          <GrupoOronoLogo />
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-md text-[#556a74] hover:bg-[#f1f5f7]"
          aria-label="Cerrar menú"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Role switcher in sidebar workspace */}
      <div className="px-3.5 py-3 border-b border-[#edf2f4] bg-[#f8fafb] shrink-0">
        <label
          htmlFor="role-switcher"
          className="block text-[11px] font-medium text-[#5c707a] mb-1"
        >
          Rol simulado (RBAC)
        </label>
        <select
          id="role-switcher"
          value={activeRole.id}
          onChange={(e) => setRole(e.target.value as typeof activeRole.id)}
          className="w-full text-[12.5px] font-medium text-[#0e2a34] bg-white border border-[#cbd5da] rounded-md px-2.5 py-1.5 cursor-pointer focus:border-[#0b6e75]"
        >
          {ROLES.map((r) => (
            <option key={r.id} value={r.id}>
              {r.shortLabel} · {r.userName}
            </option>
          ))}
        </select>
        <div className="mt-1.5 text-[11px] text-[#5e737d] flex items-center gap-1.5">
          <span>Alcance: {activeRole.scope}</span>
        </div>
      </div>

      {/* Navigation groups */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <div className="px-2.5 mb-1 text-[11px] font-semibold text-[#6b7f89]">
              {group.title}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = state.activeScreen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      navigate(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[13px] transition-colors text-left cursor-pointer ${
                      active
                        ? 'bg-[#e8f3f4] text-[#0b5c63] font-semibold'
                        : 'text-[#3a4f59] hover:bg-[#f2f6f7] hover:text-[#0e2a34]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#0b6e75]' : 'text-[#6c8089]'}`} />
                    <span className="truncate flex-1">{item.label}</span>
                    <span className={`font-mono text-[10px] shrink-0 ${active ? 'text-[#0b6e75]' : 'text-[#899aa2]'}`}>
                      {item.code}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-[#e8eef1] bg-[#f8fafb] shrink-0">
        <button
          type="button"
          onClick={resetDemo}
          className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 text-[12px] font-medium text-[#4a606a] bg-white border border-[#d2dce0] rounded-md hover:bg-[#f2f6f7] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Restablecer datos demo
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f5f7f8] text-[#0e222a]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-[256px] shrink-0 fixed inset-y-0 left-0 z-30">
        {renderSidebarContent()}
      </aside>

      {/* Mobile drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[270px] max-w-[85vw] h-full">{renderSidebarContent()}</div>
          <div
            className="flex-1 bg-[#0e222a]/40"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 lg:pl-[256px] min-w-0 flex flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-20 h-14 bg-white border-b border-[#dce3e6] px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-md text-[#3f5560] hover:bg-[#f1f5f7]"
              aria-label="Abrir menú"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav aria-label="Ubicación" className="hidden sm:flex items-center gap-1.5 text-[12.5px] text-[#5e737d] truncate">
              {crumbs.map((c, idx) => (
                <React.Fragment key={`${c}-${idx}`}>
                  {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-[#9eb0b8] shrink-0" />}
                  <span className={idx === crumbs.length - 1 ? 'text-[#0e2a34] font-medium truncate' : 'whitespace-nowrap'}>
                    {c}
                  </span>
                </React.Fragment>
              ))}
            </nav>
            <span className="sm:hidden text-[13px] font-semibold text-[#0e2a34] truncate">
              {crumbs[crumbs.length - 1]}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Global search */}
            <div className="relative hidden md:block w-64 lg:w-72">
              <Search className="w-3.5 h-3.5 text-[#788c95] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar MS, código, financiador, CUIT..."
                className="w-full pl-8 pr-3 py-1.5 text-[12.5px] bg-[#f4f7f8] border border-[#d6dfe3] rounded-md text-[#0e2a34] placeholder:text-[#788c95] focus:bg-white focus:border-[#0b6e75]"
              />
              {searchFocused && searchResults.length > 0 && (
                <div className="absolute right-0 mt-1.5 w-80 bg-white border border-[#dce3e6] rounded-lg shadow-lg py-1.5 z-50">
                  {searchResults.map((res, i) => (
                    <button
                      key={`${res.label}-${i}`}
                      type="button"
                      onMouseDown={res.onSelect}
                      className="w-full px-3 py-2 text-left hover:bg-[#f2f6f7] flex flex-col gap-0.5 cursor-pointer"
                    >
                      <span className="text-[12.5px] font-medium text-[#0e2a34] truncate">{res.label}</span>
                      <span className="text-[11px] text-[#667a84]">
                        {res.type} · {res.sub}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Saved indicator */}
            <span className="hidden sm:inline-flex items-center gap-1 text-[12px] font-medium text-[#1b6b42] whitespace-nowrap shrink-0">
              <Check className="w-3.5 h-3.5" />
              {state.lastSavedAt}
            </span>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>
      </div>

      {/* Toast stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0 no-print">
          {toasts.map((t) => {
            const cls =
              t.tone === 'error'
                ? 'bg-[#8f2424] text-white border-[#7a1e1e]'
                : t.tone === 'warning'
                ? 'bg-[#854d05] text-white border-[#6e4004]'
                : t.tone === 'info'
                ? 'bg-[#0e2a34] text-white border-[#0e2a34]'
                : 'bg-[#0b5e64] text-white border-[#084d52]';
            return (
              <div
                key={t.id}
                role="status"
                className={`rounded-lg border px-3.5 py-2.5 shadow-lg text-[13px] flex items-center justify-between gap-3 ${cls}`}
              >
                <span className="leading-snug">{t.text}</span>
                <button
                  type="button"
                  onClick={() => dismissToast(t.id)}
                  className="opacity-80 hover:opacity-100 shrink-0 cursor-pointer"
                  aria-label="Cerrar notificación"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
