import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { formatDateAR } from '../../utils/formatters';
import {
  MetricTile,
  Modal,
  PageHeader,
  PrimaryButton,
  StatusLabel,
} from '../ui/Primitives';

export function P15NewsConfirmations() {
  const {
    state,
    activeRole,
    getEfectorName,
    getFinanciadorName,
    confirmNovedadRead,
    confirmNovedadLoad,
    sendNovedadReminders,
    createNovedad,
    navigate,
  } = useAppStore();

  const [newOpen, setNewOpen] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [tipo, setTipo] = useState('Actualización de reglas');
  const [financiadorId, setFinanciadorId] = useState('fin-litoral');
  const [vigencia, setVigencia] = useState('2027-05-01');
  const [queCambia, setQueCambia] = useState('');
  const [queHacer, setQueHacer] = useState('');
  const [excepciones, setExcepciones] = useState('');
  const [urgente, setUrgente] = useState(false);

  const nov =
    state.novedades.find((n) => n.id === state.selectedNovedadId) || state.novedades[0];

  const confirmados = nov.confirmaciones.filter((c) => c.cargada).length;
  const pendientes = nov.confirmaciones.length - confirmados;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[12px] text-[#5c707a]">Novedad:</span>
          <select
            value={nov.id}
            onChange={(e) => navigate('P-15', { novedadId: e.target.value })}
            className="text-[13px] font-medium bg-white border border-[#cbd5da] rounded-md px-3 py-1.5"
          >
            {state.novedades.map((n) => (
              <option key={n.id} value={n.id}>
                {n.id} · {n.titulo}
              </option>
            ))}
          </select>
        </div>
        {(activeRole.canEditMasters || activeRole.canApproveConvenios) && (
          <PrimaryButton variant="secondary" onClick={() => setNewOpen(true)}>
            <Plus className="w-4 h-4" />
            Nueva novedad
          </PrimaryButton>
        )}
      </div>

      <PageHeader
        title={`Novedad ${nov.id}`}
        subtitle={`${nov.tipo} · ${getFinanciadorName(nov.financiadorId)} · emitida el ${formatDateAR(nov.emitidaEl)}`}
        actions={
          <StatusLabel tone={nov.urgente ? 'red' : 'green'}>
            {nov.urgente ? 'Urgente · Publicada' : nov.estado}
          </StatusLabel>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: unified message format */}
        <div className="lg:col-span-6 bg-white rounded-lg border border-[#dce3e6] p-5 space-y-4">
          <div className="border-b border-[#e8eef1] pb-3">
            <h2 className="font-display text-[19px] font-bold text-[#0e2a34]">{nov.titulo}</h2>
            <div className="text-[12.5px] text-[#5c707a] mt-1 font-mono">
              Vigencia: {formatDateAR(nov.vigenciaDesde)}
            </div>
          </div>

          <div className="space-y-3 text-[13.5px] leading-relaxed text-[#2c4049]">
            <p>
              <strong className="text-[#0e2a34]">Qué cambia:</strong> {nov.queCambia}
            </p>
            <p>
              <strong className="text-[#0e2a34]">Qué hacer:</strong> {nov.queHacer}
            </p>
            <p>
              <strong className="text-[#0e2a34]">Excepciones:</strong> {nov.excepciones}
            </p>
            <p>
              <strong className="text-[#0e2a34]">Consultas:</strong> {nov.contacto}
            </p>
          </div>
        </div>

        {/* Right: tracking per efector */}
        <div className="lg:col-span-6 space-y-4">
          <div className="grid grid-cols-2 gap-3.5">
            <MetricTile value={`${confirmados} de ${nov.confirmaciones.length}`} label="Confirmaron la carga" />
            <MetricTile value="14 días" label="Para la vigencia" />
          </div>

          <div className="bg-white rounded-lg border border-[#dce3e6] overflow-hidden">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[#f8fafb] border-b border-[#e4eaed] text-[11.5px] font-semibold text-[#566b75]">
                  <th className="py-2.5 px-4">Efector</th>
                  <th className="py-2.5 px-3 text-center">Leída</th>
                  <th className="py-2.5 px-4">Cargada en HIS</th>
                  <th className="py-2.5 px-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf1f3]">
                {nov.confirmaciones.map((c) => {
                  const isOwnEfector = activeRole.efectorId === c.efectorId || activeRole.canEditMasters;
                  return (
                    <tr key={c.efectorId}>
                      <td className="py-2.5 px-4 font-medium text-[#0e2a34] whitespace-nowrap">
                        {getEfectorName(c.efectorId)}
                      </td>
                      <td className="py-2.5 px-3 text-center font-medium text-[#15693d]">
                        {c.leida ? '✓' : '—'}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        {c.cargada ? (
                          <StatusLabel tone="green">Confirmada</StatusLabel>
                        ) : c.leida ? (
                          <StatusLabel tone="amber">Pendiente</StatusLabel>
                        ) : (
                          <StatusLabel tone="red">Sin leer</StatusLabel>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        {!c.cargada && isOwnEfector ? (
                          <div className="inline-flex items-center gap-2">
                            {!c.leida && (
                              <button
                                type="button"
                                onClick={() => confirmNovedadRead(nov.id, c.efectorId)}
                                className="text-[11.5px] font-semibold text-[#556a74] hover:underline cursor-pointer"
                              >
                                Leída
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => confirmNovedadLoad(nov.id, c.efectorId)}
                              className="text-[11.5px] font-semibold text-[#0b6e75] hover:underline cursor-pointer"
                            >
                              Confirmar carga
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11.5px] text-[#7c8f98]">{c.porAck ? 'ACK' : '—'}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pendientes > 0 && (
            <div className="flex justify-end">
              <PrimaryButton onClick={() => sendNovedadReminders(nov.id)}>
                Recordar a los {pendientes} pendientes
              </PrimaryButton>
            </div>
          )}
        </div>
      </div>

      {/* Modal: Nueva novedad */}
      <Modal
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title="Publicar nueva novedad"
        subtitle="Todos los efectores adheridos reciben exactamente el mismo mensaje."
        footer={
          <>
            <PrimaryButton variant="secondary" onClick={() => setNewOpen(false)}>Cancelar</PrimaryButton>
            <PrimaryButton
              disabled={!titulo.trim() || !queCambia.trim() || !queHacer.trim()}
              onClick={() => {
                createNovedad({
                  tipo,
                  titulo: titulo.trim(),
                  financiadorId,
                  vigenciaDesde: vigencia,
                  urgente,
                  queCambia: queCambia.trim(),
                  queHacer: queHacer.trim(),
                  excepciones: excepciones.trim() || 'Ninguna.',
                  contacto: 'Convenios GO',
                });
                setNewOpen(false);
                setTitulo('');
                setQueCambia('');
                setQueHacer('');
                setExcepciones('');
              }}
            >
              Publicar novedad
            </PrimaryButton>
          </>
        }
      >
        <div className="space-y-3.5 text-[13px]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[12px] font-medium text-[#4c616b]">Tipo</span>
              <select value={tipo} onChange={(e) => setTipo(e.target.value)} className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-1.5 bg-white">
                <option value="Actualización de reglas">Actualización de reglas</option>
                <option value="Absorción de plan">Absorción de plan</option>
                <option value="Actualización de aranceles">Actualización de aranceles</option>
                <option value="Alta de financiador">Alta de financiador</option>
              </select>
            </label>
            <label className="block">
              <span className="text-[12px] font-medium text-[#4c616b]">Financiador</span>
              <select value={financiadorId} onChange={(e) => setFinanciadorId(e.target.value)} className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-1.5 bg-white">
                {state.financiadores.map((f) => (
                  <option key={f.id} value={f.id}>{f.denominacionComercial}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="block">
            <span className="text-[12px] font-medium text-[#4c616b]">Título</span>
            <input type="text" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ej: Cambio de autorización para RM cardíaca" className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-1.5" />
          </label>
          <label className="block">
            <span className="text-[12px] font-medium text-[#4c616b]">Vigencia desde</span>
            <input type="date" value={vigencia} onChange={(e) => setVigencia(e.target.value)} className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-1.5 font-mono" />
          </label>
          <label className="block">
            <span className="text-[12px] font-medium text-[#4c616b]">Qué cambia</span>
            <textarea rows={2} value={queCambia} onChange={(e) => setQueCambia(e.target.value)} className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-1.5" />
          </label>
          <label className="block">
            <span className="text-[12px] font-medium text-[#4c616b]">Qué hacer en cada efector</span>
            <textarea rows={2} value={queHacer} onChange={(e) => setQueHacer(e.target.value)} className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-1.5" />
          </label>
          <label className="block">
            <span className="text-[12px] font-medium text-[#4c616b]">Excepciones</span>
            <input type="text" value={excepciones} onChange={(e) => setExcepciones(e.target.value)} placeholder="Opcional" className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-1.5" />
          </label>
          <label className="inline-flex items-center gap-2 text-[12.5px] cursor-pointer">
            <input type="checkbox" checked={urgente} onChange={(e) => setUrgente(e.target.checked)} className="accent-[#a62929]" />
            Marcar como urgente (exige confirmación priorizada)
          </label>
        </div>
      </Modal>
    </div>
  );
}
