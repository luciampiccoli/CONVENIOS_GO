import React from 'react';
import { ROLES } from '../../data/seedData';
import { useAppStore } from '../../store/useAppStore';
import { PageHeader, PrimaryButton, StatusLabel } from '../ui/Primitives';

export function SecurityAuditScreen() {
  const { state, activeRole, setRole } = useAppStore();

  return (
    <div className="space-y-8">
      <PageHeader
        title="Seguridad, roles RBAC y auditoría inmutable"
        subtitle="Segregación estricta por efector, separación de funciones y registro automático de cada operación (RFP Sección 2.3)."
      />

      {/* Roles RBAC table */}
      <section>
        <h2 className="font-display text-[15px] font-bold text-[#0e2a34] mb-2.5">
          Modelo de roles y permisos configurables
        </h2>
        <div className="bg-white rounded-lg border border-[#dce3e6] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[#f8fafb] border-b border-[#e4eaed] text-[11.5px] font-semibold text-[#566b75]">
                  <th className="py-2.5 px-4">Rol</th>
                  <th className="py-2.5 px-4">Alcance</th>
                  <th className="py-2.5 px-4">Usuario demo</th>
                  <th className="py-2.5 px-4">Permisos principales</th>
                  <th className="py-2.5 px-4 text-right">Simular</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf1f3]">
                {ROLES.map((r) => {
                  const active = r.id === activeRole.id;
                  return (
                    <tr key={r.id} className={active ? 'bg-[#f1f9f9]' : 'hover:bg-[#f8fafb]'}>
                      <td className="py-2.5 px-4 font-semibold text-[#0e2a34] whitespace-nowrap">{r.label}</td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <StatusLabel tone={r.scope === 'Local' ? 'amber' : 'blue'}>{r.scope}</StatusLabel>
                      </td>
                      <td className="py-2.5 px-4 text-[#4c616b] whitespace-nowrap">{r.userName}</td>
                      <td className="py-2.5 px-4 text-[#4c616b] max-w-md">{r.description}</td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        {active ? (
                          <StatusLabel tone="green">Activo</StatusLabel>
                        ) : (
                          <PrimaryButton
                            variant="secondary"
                            className="py-1 px-2.5 text-[12px]"
                            onClick={() => setRole(r.id)}
                          >
                            Usar rol
                          </PrimaryButton>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Immutable Audit Log */}
      <section>
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="font-display text-[15px] font-bold text-[#0e2a34]">
            Registro de auditoría inmutable ({state.auditLog.length} eventos)
          </h2>
          <span className="text-[12px] text-[#5e737d]">Conservación requerida: 10 años · Sin borrado físico</span>
        </div>
        <div className="bg-white rounded-lg border border-[#dce3e6] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead>
                <tr className="bg-[#f8fafb] border-b border-[#e4eaed] text-[11.5px] font-semibold text-[#566b75]">
                  <th className="py-2.5 px-4 whitespace-nowrap">Fecha / Hora</th>
                  <th className="py-2.5 px-4">Usuario / Rol</th>
                  <th className="py-2.5 px-4">Acción</th>
                  <th className="py-2.5 px-4">Entidad</th>
                  <th className="py-2.5 px-4">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf1f3]">
                {state.auditLog.map((entry) => (
                  <tr key={entry.id}>
                    <td className="py-2.5 px-4 font-mono text-[11.5px] text-[#556a74] whitespace-nowrap tabular-nums">
                      {entry.fechaHora}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <div className="font-medium text-[#0e2a34]">{entry.usuario}</div>
                      <div className="text-[11px] text-[#667a84]">{entry.rol}</div>
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-[#0b5c63] whitespace-nowrap">
                      {entry.accion}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[11.5px] text-[#0e2a34] whitespace-nowrap">
                      {entry.entidad}
                    </td>
                    <td className="py-2.5 px-4 text-[#455a64]">
                      {entry.detalle}
                      {entry.valorAnterior && entry.valorNuevo && (
                        <div className="text-[11px] font-mono text-[#627781] mt-0.5">
                          {entry.valorAnterior} → {entry.valorNuevo}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
