import React, { useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { formatARS, formatDateAR } from '../../utils/formatters';
import {
  InlineCallout,
  Modal,
  PageHeader,
  PrimaryButton,
  StatusLabel,
} from '../ui/Primitives';

type Tab = 'general' | 'efectores' | 'planes' | 'convenios' | 'his' | 'historial';

export function P02FinanciadorDetail() {
  const {
    state,
    activeRole,
    navigate,
    getEfectorName,
    absorbPlan,
    inactivateFinanciador,
    activateFinanciadorConvenido,
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<Tab>('efectores');
  const [absorbOpen, setAbsorbOpen] = useState(false);
  const [bajaOpen, setBajaOpen] = useState(false);
  const [convenirOpen, setConvenirOpen] = useState(false);

  // Absorb form
  const [planAbsId, setPlanAbsId] = useState('pl-a1');
  const [planRecId, setPlanRecId] = useState('pl-200');
  const [absDate, setAbsDate] = useState('2027-04-01');

  // Baja form (CU-09)
  const [bajaMotivo, setBajaMotivo] = useState('Falta de pago reiterada (>90 días)');
  const [bajaFecha, setBajaFecha] = useState('2027-06-15');
  const [bajaAlcance, setBajaAlcance] = useState<'todos' | 'ef-norte'>('todos');

  const financiador =
    state.financiadores.find((f) => f.id === state.selectedFinanciadorId) || state.financiadores[0];
  const planes = state.planes.filter((p) => p.financiadorId === financiador.id);
  const convenios = state.convenios.filter((c) => c.financiadorId === financiador.id);
  const historial = state.auditLog.filter(
    (a) =>
      a.entidad.includes(financiador.denominacionComercial) ||
      a.detalle.includes(financiador.denominacionComercial) ||
      (financiador.id === 'fin-litoral' && a.entidad.includes('N-2027-0057'))
  );

  const derivaciones = financiador.estadosPorEfector.filter((e) => e.estado === 'Activo por derivación');

  const estadoTone = (est: string) =>
    est === 'Activo' ? 'green' : est === 'Activo por derivación' ? 'blue' : 'slate';
  const condTone = (cond: string) => (cond === 'Convenido' ? 'blue' : 'slate');
  const confTone = (conf: string) =>
    conf === 'Confirmado' ? 'green' : conf === 'Pendiente' ? 'amber' : 'slate';

  const canEdit = activeRole.canEditMasters || activeRole.canValidateGo;

  return (
    <div>
      {/* Selector bar to switch between financiadores */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-[12px] font-medium text-[#5c707a]">Financiador:</span>
        <select
          value={financiador.id}
          onChange={(e) => navigate('P-02', { financiadorId: e.target.value })}
          className="text-[13px] font-medium bg-white border border-[#cbd5da] rounded-md px-3 py-1.5 text-[#0e2a34] cursor-pointer"
        >
          {state.financiadores.map((f) => (
            <option key={f.id} value={f.id}>
              {f.codigoInterno} · {f.denominacionComercial} ({f.condicionGrupo})
            </option>
          ))}
        </select>
      </div>

      <PageHeader
        title={financiador.denominacionComercial}
        meta={
          <>
            <span className="font-mono">{financiador.codigoInterno}</span>
            <span aria-hidden="true">·</span>
            <span>{financiador.tipo}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">CUIT {financiador.cuit}</span>
          </>
        }
        actions={
          <>
            <StatusLabel tone={estadoTone(financiador.estadoGrupo)}>
              {financiador.estadoGrupo}
            </StatusLabel>
            <StatusLabel tone={condTone(financiador.condicionGrupo)}>
              {financiador.condicionGrupo}
            </StatusLabel>
            {financiador.condicionGrupo === 'No convenido' && (activeRole.canValidateGo || activeRole.canApproveConvenios) && (
              <PrimaryButton variant="secondary" onClick={() => setConvenirOpen(true)}>
                Pasar a Convenido
              </PrimaryButton>
            )}
            <PrimaryButton onClick={() => navigate('P-15')}>
              Nueva novedad
            </PrimaryButton>
            {canEdit && !financiador.excepcionesBaja && (
              <PrimaryButton variant="danger" onClick={() => setBajaOpen(true)}>
                Inactivar
              </PrimaryButton>
            )}
          </>
        }
      />

      {financiador.excepcionesBaja && (
        <div className="mb-5">
          <InlineCallout tone="error" title={`Financiador inactivo desde ${formatDateAR(financiador.excepcionesBaja.fechaBaja)}.`}>
            Motivo: {financiador.excepcionesBaja.motivo}. Grupos que continúan en atención:{' '}
            {financiador.excepcionesBaja.gruposEnCurso.map((g) => `${g.grupo} (${g.hastaCuando})`).join(' · ')}.
          </InlineCallout>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-[#dce3e6] mb-5 flex items-center gap-1 overflow-x-auto">
        {(
          [
            ['general', 'Datos generales'],
            ['efectores', 'Estado por efector'],
            ['planes', `Planes (${planes.length})`],
            ['convenios', `Convenios (${convenios.length})`],
            ['his', 'Códigos en HIS'],
            ['historial', 'Historial'],
          ] as [Tab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`px-3.5 py-2.5 text-[13px] font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === id
                ? 'border-[#0b6e75] text-[#0b5c63]'
                : 'border-transparent text-[#586d77] hover:text-[#0e2a34]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'efectores' && (
        <div className="space-y-4">
          <div className="bg-white rounded-lg border border-[#dce3e6] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#e4eaed] bg-[#f8fafb] text-[11.5px] font-semibold text-[#566b75]">
                    <th className="py-2.5 px-4">Efector</th>
                    <th className="py-2.5 px-4">Estado</th>
                    <th className="py-2.5 px-4">Condición</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Desde</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Código en HIS</th>
                    <th className="py-2.5 px-4">Confirmación</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf1f3] text-[13px]">
                  {financiador.estadosPorEfector.map((row) => (
                    <tr key={row.efectorId} className="hover:bg-[#f7fafb]">
                      <td className="py-2.5 px-4 font-medium text-[#0e2a34] whitespace-nowrap">
                        {getEfectorName(row.efectorId)}
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusLabel tone={estadoTone(row.estado)}>{row.estado}</StatusLabel>
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusLabel tone={condTone(row.condicion)}>{row.condicion}</StatusLabel>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[12px] text-[#4c616b] tabular-nums whitespace-nowrap">
                        {formatDateAR(row.desde)}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[12px] font-medium text-[#0e2a34]">
                        {row.codigoHis || '—'}
                      </td>
                      <td className="py-2.5 px-4">
                        {row.confirmacion === '—' ? (
                          <span className="text-[#8a9ca4]">—</span>
                        ) : (
                          <StatusLabel tone={confTone(row.confirmacion)}>{row.confirmacion}</StatusLabel>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {derivaciones.map((d) => (
            <InlineCallout
              key={d.efectorId}
              tone="info"
              title={`${getEfectorName(d.efectorId)}, alcance de la derivación:`}
            >
              {d.alcanceDerivacion || 'Prácticas habilitadas según convenio.'}
            </InlineCallout>
          ))}

          {/* Planes summary right beneath like P-02 */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="font-display text-[15px] font-bold text-[#0e2a34]">Planes</h2>
              {canEdit && planes.length >= 2 && (
                <PrimaryButton variant="secondary" className="py-1.5 px-3 text-[12px]" onClick={() => setAbsorbOpen(true)}>
                  Registrar absorción
                </PrimaryButton>
              )}
            </div>
            <div className="bg-white rounded-lg border border-[#dce3e6] overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#e4eaed] bg-[#f8fafb] text-[11.5px] font-semibold text-[#566b75]">
                    <th className="py-2.5 px-4">Plan</th>
                    <th className="py-2.5 px-4">Estado</th>
                    <th className="py-2.5 px-4">Vacunas</th>
                    <th className="py-2.5 px-4">Relación</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf1f3] text-[13px]">
                  {planes.map((p) => {
                    const absorbidos = (p.absorbeAPlanIds || [])
                      .map((id) => state.planes.find((x) => x.id === id)?.nombre)
                      .filter(Boolean);
                    const receptor = p.absorbidoPorPlanId
                      ? state.planes.find((x) => x.id === p.absorbidoPorPlanId)?.nombre
                      : null;
                    return (
                      <tr key={p.id}>
                        <td className="py-2.5 px-4 font-medium text-[#0e2a34]">{p.nombre}</td>
                        <td className="py-2.5 px-4">
                          <StatusLabel tone={p.estado === 'Activo' ? 'green' : 'slate'}>
                            {p.estado}
                          </StatusLabel>
                        </td>
                        <td className="py-2.5 px-4 text-[#4c616b]">{p.vacunas}</td>
                        <td className="py-2.5 px-4 text-[#4c616b]">
                          {absorbidos.length > 0
                            ? `Absorbe a ${absorbidos.join(', ')} desde 01/04/2027`
                            : receptor
                            ? `Absorbido por ${receptor}`
                            : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'general' && (
        <div className="bg-white rounded-lg border border-[#dce3e6] p-5 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-[13px]">
          {[
            ['Razón social', financiador.razonSocial],
            ['Denominación comercial', financiador.denominacionComercial],
            ['CUIT', financiador.cuit],
            ['Condición de IVA', financiador.condicionIva],
            ['Modalidad de convenio', financiador.modalidad],
            ['Condición de pago', financiador.condicionPago],
            ['Presentación de facturas', financiador.presentacionFacturas],
            ['Cláusula de actualización', financiador.clausulaActualizacion],
          ].map(([k, v]) => (
            <div key={k} className="border-b border-[#edf1f3] pb-2.5">
              <div className="text-[11.5px] font-medium text-[#627781]">{k}</div>
              <div className="text-[#0e2a34] font-medium mt-0.5">{v}</div>
            </div>
          ))}
          <div className="md:col-span-2 pt-2">
            <h3 className="font-display text-[14px] font-bold text-[#0e2a34] mb-2">Contactos</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {financiador.contactos.map((c) => (
                <div key={c.email} className="border border-[#e4eaed] rounded-md p-3 bg-[#f8fafb]">
                  <div className="font-medium text-[#0e2a34]">{c.nombre}</div>
                  <div className="text-[12px] text-[#586d77]">{c.cargo}</div>
                  <div className="text-[12px] font-mono text-[#0b5c63] mt-1">{c.email}</div>
                  <div className="text-[12px] text-[#586d77]">{c.telefono}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'planes' && (
        <div className="space-y-3">
          {planes.map((p) => (
            <div key={p.id} className="bg-white rounded-lg border border-[#dce3e6] p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-[11.5px] text-[#5d727c] mr-2">{p.codigoInterno}</span>
                  <span className="font-display font-bold text-[#0e2a34] text-[15px]">{p.nombre}</span>
                </div>
                <StatusLabel tone={p.estado === 'Activo' ? 'green' : 'slate'}>{p.estado}</StatusLabel>
              </div>
              <p className="text-[13px] text-[#3a4f59]">{p.prestaciones}</p>
              <div className="text-[12px] text-[#5b707a] flex flex-wrap gap-x-2 gap-y-1">
                <span>Vacunas: {p.vacunas}</span>
                <span aria-hidden="true">·</span>
                <span>Vigencia desde {formatDateAR(p.vigenciaDesde)}</span>
                {p.vigenciaHasta && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Hasta {formatDateAR(p.vigenciaHasta)}</span>
                  </>
                )}
              </div>
              {p.motivoBaja && (
                <div className="text-[12px] text-[#8c5206] font-medium">{p.motivoBaja}</div>
              )}
            </div>
          ))}
        </div>
      )}

      {activeTab === 'convenios' && (
        <div className="space-y-3">
          {convenios.length === 0 ? (
            <div className="bg-white rounded-lg border border-[#dce3e6] p-6 text-center text-[13px] text-[#5b707a]">
              Este financiador no tiene convenios vigentes registrados (condición: {financiador.condicionGrupo}).
            </div>
          ) : (
            convenios.map((c) => (
              <div key={c.id} className="bg-white rounded-lg border border-[#dce3e6] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11.5px] text-[#0b6e75]">{c.codigo}</span>
                    <span className="font-display font-bold text-[#0e2a34]">{c.nombre}</span>
                    <StatusLabel tone={c.estado === 'Vigente' ? 'green' : 'amber'}>{c.estado}</StatusLabel>
                  </div>
                  <div className="text-[12.5px] text-[#556a74] mt-1 flex flex-wrap gap-x-2">
                    <span>{c.modalidad}</span>
                    <span>·</span>
                    <span>{c.nomenclador} ({c.versionNomenclador})</span>
                    <span>·</span>
                    <span className="tabular-nums">Vigencia {formatDateAR(c.vigenciaDesde)} al {formatDateAR(c.vigenciaHasta)}</span>
                  </div>
                </div>
                <div className="text-right font-mono text-[12px] tabular-nums text-[#0e2a34] shrink-0">
                  <div>UH: {formatARS(c.valorUH)}</div>
                  <div>UG: {formatARS(c.valorUG)}</div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'his' && (
        <div className="bg-white rounded-lg border border-[#dce3e6] overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#e4eaed] bg-[#f8fafb] text-[11.5px] font-semibold text-[#566b75]">
                <th className="py-2.5 px-4">Efector</th>
                <th className="py-2.5 px-4">Código HIS</th>
                <th className="py-2.5 px-4">Descripción en HIS</th>
                <th className="py-2.5 px-4">Estado en HIS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf1f3] text-[13px]">
              {financiador.estadosPorEfector.map((row) => (
                <tr key={row.efectorId}>
                  <td className="py-2.5 px-4 font-medium text-[#0e2a34]">{getEfectorName(row.efectorId)}</td>
                  <td className="py-2.5 px-4 font-mono text-[12px]">{row.codigoHis || '—'}</td>
                  <td className="py-2.5 px-4 text-[#4c616b]">{row.hisNombre || '—'}</td>
                  <td className="py-2.5 px-4">
                    <StatusLabel tone={row.hisEstado === 'Activo' ? 'green' : 'slate'}>
                      {row.hisEstado || 'No figura en HIS'}
                    </StatusLabel>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'historial' && (
        <div className="bg-white rounded-lg border border-[#dce3e6] divide-y divide-[#edf1f3]">
          {historial.length === 0 ? (
            <div className="p-6 text-center text-[13px] text-[#5b707a]">
              Sin movimientos recientes registrados para este financiador.
            </div>
          ) : (
            historial.map((h) => (
              <div key={h.id} className="p-4 flex flex-col gap-0.5 text-[13px]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[#0e2a34]">{h.accion}</span>
                  <span className="text-[12px] text-[#60757f] font-mono tabular-nums">{h.fechaHora}</span>
                  <span className="text-[12px] text-[#586d77]">· {h.usuario}</span>
                </div>
                <div className="text-[#455a64]">{h.detalle}</div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Modal Absorción CU-08 */}
      <Modal
        open={absorbOpen}
        onClose={() => setAbsorbOpen(false)}
        title="Registrar absorción de plan (CU-08)"
        subtitle={`Financiador: ${financiador.denominacionComercial}`}
        footer={
          <>
            <PrimaryButton variant="secondary" onClick={() => setAbsorbOpen(false)}>Cancelar</PrimaryButton>
            <PrimaryButton
              onClick={() => {
                absorbPlan(financiador.id, planAbsId, planRecId, absDate);
                setAbsorbOpen(false);
              }}
            >
              Confirmar absorción
            </PrimaryButton>
          </>
        }
      >
        <div className="space-y-4 text-[13px]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[12px] font-medium text-[#4c616b]">Plan absorbido (pasa a Inactivo)</span>
              <select
                value={planAbsId}
                onChange={(e) => setPlanAbsId(e.target.value)}
                className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-2 bg-white"
              >
                {planes.map((p) => (
                  <option key={p.id} value={p.id}>{p.nombre}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-[12px] font-medium text-[#4c616b]">Plan receptor</span>
              <select
                value={planRecId}
                onChange={(e) => setPlanRecId(e.target.value)}
                className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-2 bg-white"
              >
                {planes.map((p) => (
                  <option key={p.id} value={p.id}>{p.nombre}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="block">
            <span className="text-[12px] font-medium text-[#4c616b]">Vigencia desde</span>
            <input
              type="date"
              value={absDate}
              onChange={(e) => setAbsDate(e.target.value)}
              className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-2 font-mono"
            />
          </label>
          <InlineCallout tone="info">
            Las prestaciones anteriores a la fecha de vigencia se resuelven con el plan absorbido; desde esa fecha en adelante aplican las reglas y vacunas del plan receptor.
          </InlineCallout>
        </div>
      </Modal>

      {/* Modal Inactivación CU-09 */}
      <Modal
        open={bajaOpen}
        onClose={() => setBajaOpen(false)}
        title={`Inactivar ${financiador.denominacionComercial} (CU-09)`}
        subtitle="Baja lógica con protección de pacientes en curso y notificación urgente a efectores."
        footer={
          <>
            <PrimaryButton variant="secondary" onClick={() => setBajaOpen(false)}>Cancelar</PrimaryButton>
            <PrimaryButton
              variant="danger"
              onClick={() => {
                inactivateFinanciador(
                  financiador.id,
                  bajaMotivo,
                  bajaFecha,
                  bajaAlcance === 'todos' ? ['todos'] : ['ef-norte'],
                  [
                    { grupo: 'Pacientes internados', hastaCuando: 'Hasta alta médica', formaCobro: 'Facturación directa al financiador' },
                    { grupo: 'Cirugías programadas', hastaCuando: '30/06/2027', formaCobro: 'Carta de compromiso vigente' },
                    { grupo: 'Embarazos en 3.º trimestre', hastaCuando: 'Hasta parto y puerperio', formaCobro: 'Convenio de continuidad' },
                  ]
                );
                setBajaOpen(false);
              }}
            >
              Confirmar baja lógica
            </PrimaryButton>
          </>
        }
      >
        <div className="space-y-4 text-[13px]">
          <label className="block">
            <span className="text-[12px] font-medium text-[#4c616b]">Motivo</span>
            <input
              type="text"
              value={bajaMotivo}
              onChange={(e) => setBajaMotivo(e.target.value)}
              className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-2"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[12px] font-medium text-[#4c616b]">Fecha de vigencia de la baja</span>
              <input
                type="date"
                value={bajaFecha}
                onChange={(e) => setBajaFecha(e.target.value)}
                className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-2 font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[12px] font-medium text-[#4c616b]">Alcance</span>
              <select
                value={bajaAlcance}
                onChange={(e) => setBajaAlcance(e.target.value as 'todos' | 'ef-norte')}
                className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-2 bg-white"
              >
                <option value="todos">Todo el Grupo (7 efectores)</option>
                <option value="ef-norte">Solo Sanatorio Norte</option>
              </select>
            </label>
          </div>
          <div className="rounded-md border border-[#e4eaed] bg-[#f8fafb] p-3">
            <div className="text-[12px] font-semibold text-[#0e2a34] mb-1.5">
              Grupos exceptuados que continúan en atención
            </div>
            <ul className="space-y-1 text-[12px] text-[#4a606a]">
              <li>• Pacientes internados — hasta alta médica</li>
              <li>• Cirugías programadas — hasta 30/06/2027</li>
              <li>• Embarazos en tercer trimestre — hasta parto y puerperio</li>
            </ul>
          </div>
          <InlineCallout tone="warning">
            El código interno <span className="font-mono">{financiador.codigoInterno}</span> no podrá reutilizarse. Se emitirá una novedad urgente y el simulador bloqueará prestaciones nuevas desde la fecha indicada.
          </InlineCallout>
        </div>
      </Modal>

      {/* Modal Pasar a Convenido CU-07 */}
      <Modal
        open={convenirOpen}
        onClose={() => setConvenirOpen(false)}
        title="Validar activación como Convenido (CU-07)"
        subtitle={`No crea un segundo registro: actualiza ${financiador.codigoInterno}.`}
        footer={
          <>
            <PrimaryButton variant="secondary" onClick={() => setConvenirOpen(false)}>Cancelar</PrimaryButton>
            <PrimaryButton
              onClick={() => {
                activateFinanciadorConvenido(financiador.id, ['ef-norte', 'ef-centro', 'ef-este']);
                setConvenirOpen(false);
              }}
            >
              Validar Gerencia GO
            </PrimaryButton>
          </>
        }
      >
        <div className="space-y-3 text-[13px]">
          <p className="text-[#3a4f59]">
            Al validar, la condición de <strong>{financiador.denominacionComercial}</strong> pasará a <strong>Convenido</strong> en 3 efectores: Sanatorio Norte, Sanatorio Centro y Sanatorio Este.
          </p>
          <div className="rounded-md border border-[#dce3e6] divide-y divide-[#edf1f3] text-[12.5px]">
            <div className="px-3 py-2 flex items-center justify-between">
              <span>Datos obligatorios y CUIT único</span>
              <StatusLabel tone="green">Completo</StatusLabel>
            </div>
            <div className="px-3 py-2 flex items-center justify-between">
              <span>Catálogo de planes con cobertura de vacunas</span>
              <StatusLabel tone="green">Completo</StatusLabel>
            </div>
            <div className="px-3 py-2 flex items-center justify-between">
              <span>Homologación en HIS</span>
              <StatusLabel tone="amber">Confirmación pendiente</StatusLabel>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
