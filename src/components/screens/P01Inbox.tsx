import React from 'react';
import { ArrowRight, PlayCircle } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import type { ScreenId } from '../../types/domain';
import { InlineCallout, MetricTile, PageHeader, PrimaryButton, StatusLabel } from '../ui/Primitives';

const DEMO_SHORTCUTS: { cu: string; label: string; screen: ScreenId; role?: string }[] = [
  { cu: 'CU-02', label: 'Homologar MS y baja RX-0442', screen: 'P-07' },
  { cu: 'CU-03', label: 'Excepción con superposición', screen: 'P-11' },
  { cu: 'CU-04', label: 'Aumento 8 % con vista previa', screen: 'P-12' },
  { cu: 'CU-05 / 12', label: 'Simular RM y débito histórico', screen: 'P-13' },
  { cu: 'CU-06', label: 'Rechazo parcial HIS y reintento', screen: 'P-14' },
  { cu: 'CU-13', label: 'Vincular financiadores por CUIT', screen: 'P-03' },
];

export function P01Inbox() {
  const { state, activeRole, navigate, resolveAlert } = useAppStore();

  const roleTasks = state.tasks.filter(
    (t) => !t.completada && (t.roles.includes(activeRole.id) || activeRole.id === 'admin_seguridad')
  );

  const pendingConfirmCount = state.novedades.reduce(
    (acc, n) => acc + n.confirmaciones.filter((c) => !c.cargada).length,
    0
  );

  const errorBatchCount = state.integrationBatches.filter((b) =>
    b.efectores.some((e) => e.estado === 'Error parcial' || e.estado === 'Rechazado')
  ).length;

  const expiringConvenios = state.convenios.filter((c) => c.estado === 'Por vencer').length;

  const activeAlerts = state.alerts.filter((a) => !a.resuelta);

  return (
    <div>
      <PageHeader
        title="Mis tareas"
        subtitle={`Lo que espera una decisión tuya como ${activeRole.label}, ordenado por vencimiento.`}
        meta={
          <>
            <span>Usuario: {activeRole.userName}</span>
            <span aria-hidden="true">·</span>
            <span>Alcance: {activeRole.scope}</span>
            {activeRole.efectorId && (
              <>
                <span aria-hidden="true">·</span>
                <span>Solo tu efector es editable</span>
              </>
            )}
          </>
        }
        actions={
          <PrimaryButton variant="secondary" onClick={() => navigate('P-13')}>
            Abrir simulador
          </PrimaryButton>
        }
      />

      {/* 4 clickable KPI indicators (P-01) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-7">
        <MetricTile
          value={roleTasks.length}
          label="Pendientes de mi aprobación"
          onClick={() => roleTasks[0] && navigate(roleTasks[0].screen, { entityId: roleTasks[0].entityId } as never)}
        />
        <MetricTile
          value={expiringConvenios}
          label={`Convenios que vencen en ${state.config.alertaVencimientoDias} días`}
          onClick={() => navigate('P-02', { financiadorId: 'fin-pampa' })}
        />
        <MetricTile
          value={pendingConfirmCount}
          label="Efectores sin confirmar novedad"
          onClick={() => navigate('P-15')}
        />
        <MetricTile
          value={errorBatchCount}
          label="Envío a HIS con error"
          tone={errorBatchCount > 0 ? 'red' : 'default'}
          onClick={() => navigate('P-14')}
        />
      </div>

      {/* Bandeja de aprobación */}
      <section className="mb-7">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-[15px] font-bold text-[#0e2a34]">
            Bandeja de aprobación y seguimiento
          </h2>
          <span className="text-[12px] text-[#5e737d] tabular-nums">
            {roleTasks.length} {roleTasks.length === 1 ? 'tarea activa' : 'tareas activas'}
          </span>
        </div>

        <div className="bg-white rounded-lg border border-[#dce3e6] overflow-hidden">
          {roleTasks.length === 0 ? (
            <div className="px-5 py-8 text-center text-[13px] text-[#586d77]">
              No tenés tareas pendientes para este rol en este momento.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#e4eaed] bg-[#f8fafb] text-[11.5px] font-semibold text-[#566b75]">
                    <th className="py-2.5 px-4">Tarea</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Origen</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Vence</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf1f3] text-[13px]">
                  {roleTasks.map((task) => (
                    <tr key={task.id} className="hover:bg-[#f7fafb] transition-colors">
                      <td className="py-3 px-4 font-medium text-[#0e2a34]">{task.titulo}</td>
                      <td className="py-3 px-4 text-[#556a74] whitespace-nowrap">{task.origen}</td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusLabel
                          tone={
                            task.urgencia === 'alta'
                              ? 'red'
                              : task.urgencia === 'media'
                              ? 'amber'
                              : 'slate'
                          }
                        >
                          {task.vence}
                        </StatusLabel>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <PrimaryButton
                          className="py-1.5 px-3 text-[12px]"
                          onClick={() => navigate(task.screen)}
                        >
                          Revisar
                        </PrimaryButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Alertas */}
      <section className="mb-8 space-y-2.5">
        <h2 className="font-display text-[15px] font-bold text-[#0e2a34] mb-2">Alertas</h2>
        {activeAlerts.length === 0 ? (
          <div className="rounded-lg border border-[#dce3e6] bg-white px-4 py-3 text-[13px] text-[#556a74]">
            Sin alertas abiertas.
          </div>
        ) : (
          activeAlerts.map((al) => (
            <InlineCallout
              key={al.id}
              tone={al.tipo === 'error' ? 'error' : 'warning'}
              title={al.titulo}
              action={
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(al.screen)}
                    className="text-[12.5px] font-semibold underline underline-offset-2 hover:opacity-80 cursor-pointer whitespace-nowrap"
                  >
                    {al.accionLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => resolveAlert(al.id)}
                    className="text-[11.5px] opacity-75 hover:opacity-100 cursor-pointer whitespace-nowrap"
                  >
                    Descartar
                  </button>
                </div>
              }
            >
              {al.descripcion}
            </InlineCallout>
          ))
        )}
      </section>

      {/* Guión de demostración RFP §5.3 */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-display text-[15px] font-bold text-[#0e2a34]">
              Recorrido rápido de casos de demostración (RFP Sección 5.3)
            </h2>
            <p className="text-[12.5px] text-[#5b707a]">
              Accesos directos a los escenarios críticos con los datos de ejemplo del documento.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {DEMO_SHORTCUTS.map((sc) => (
            <button
              key={sc.cu}
              type="button"
              onClick={() => navigate(sc.screen)}
              className="group text-left bg-white border border-[#dce3e6] hover:border-[#0b6e75] rounded-lg px-4 py-3 transition-colors flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="min-w-0">
                <div className="font-mono text-[11px] font-semibold text-[#0b6e75]">{sc.cu}</div>
                <div className="text-[13px] font-medium text-[#0e2a34] mt-0.5 truncate">{sc.label}</div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#8ea1aa] group-hover:text-[#0b6e75] shrink-0 transition-colors" />
            </button>
          ))}
        </div>
        <div className="mt-3 text-[12px] text-[#60757f] flex items-center gap-1.5">
          <PlayCircle className="w-3.5 h-3.5 text-[#0b6e75] shrink-0" />
          <span>Podés cambiar de rol en el panel izquierdo para comprobar la segregación por efector y la separación de funciones.</span>
        </div>
      </section>
    </div>
  );
}
