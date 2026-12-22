import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { INITIAL_STATE, ROLES } from '../data/seedData';
import type {
  AppState,
  BillingRule,
  CategoriaMs,
  FinanciadorEfectorEstado,
  LocalUnmappedCode,
  MassPriceBatch,
  MsOperativaEfector,
  MsRequest,
  Novedad,
  RoleDefinition,
  RoleId,
  ScreenId,
} from '../types/domain';
import { nowTimestampAR } from '../utils/formatters';

const STORAGE_KEY = 'grupo_orono_convenios_rfp_v1';

interface ToastMessage {
  id: string;
  tone: 'success' | 'info' | 'warning' | 'error';
  text: string;
}

interface AppContextValue {
  state: AppState;
  activeRole: RoleDefinition;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  setRole: (roleId: RoleId) => void;
  navigate: (
    screen: ScreenId,
    options?: {
      financiadorId?: string;
      msId?: string;
      requestId?: string;
      batchId?: string;
      novedadId?: string;
      matrixFilter?: AppState['matrixFilter'];
    }
  ) => void;
  resetDemo: () => void;
  // Audit helper
  getEfectorName: (efectorId: string) => string;
  getFinanciadorName: (financiadorId: string) => string;
  // Domain mutations
  resolveNomencladorDiff: (nomencladorId: string, diffId: string, resolucion: string) => void;
  approveNomencladorVersion: (nomencladorId: string) => void;
  returnNomencladorVersion: (nomencladorId: string, observacion: string) => void;
  addRequestComment: (requestId: string, texto: string) => void;
  advanceMsRequestStage: (requestId: string, note?: string) => void;
  createMsRequest: (payload: {
    codigoLocalOrigen?: string;
    nombrePropuesto: string;
    motivo: string;
    servicio: 'Propio' | 'Derivado';
    condicionConvenio: 'Convenio' | 'A convenir' | 'A presupuestar' | 'Particular';
    maestrosAfectados: 'MS' | 'Billing Code' | 'MS y Billing Code';
    justificacionNoDuplicado: string;
    practicasParecidas: { msCodigo: string; nombre: string; similitud: number }[];
  }) => MsRequest;
  updateMsHomologacion: (
    msId: string,
    efectorId: string,
    patch: Partial<MsOperativaEfector>,
    auditDetail?: string
  ) => void;
  updateFinanciadorEfector: (
    financiadorId: string,
    efectorId: string,
    patch: Partial<FinanciadorEfectorEstado>,
    auditDetail?: string
  ) => void;
  bulkLinkFinanciadoresByCuit: (efectorId: string, financiadorIds: string[]) => void;
  updateUnmappedCode: (codeId: string, patch: Partial<LocalUnmappedCode>) => void;
  saveBillingRule: (rule: Omit<BillingRule, 'id' | 'registradaEl' | 'registradaPor'>, closeRuleId?: string, closeDate?: string) => void;
  approveMassPriceBatch: (batchId: string) => void;
  createMassPriceBatch: (batch: MassPriceBatch) => void;
  resolveIntegrationRejection: (batchId: string, efectorId: string, codigo?: string) => void;
  retryWaitingEfector: (batchId: string, efectorId: string) => void;
  confirmNovedadRead: (novedadId: string, efectorId: string) => void;
  confirmNovedadLoad: (novedadId: string, efectorId: string) => void;
  sendNovedadReminders: (novedadId: string) => void;
  createNovedad: (payload: Omit<Novedad, 'id' | 'emitidaEl' | 'confirmaciones' | 'estado'>) => void;
  absorbPlan: (financiadorId: string, planAbsorbidoId: string, planReceptorId: string, fechaDesde: string) => void;
  inactivateFinanciador: (
    financiadorId: string,
    motivo: string,
    fechaBaja: string,
    efectoresAlcanzados: string[],
    gruposEnCurso: { grupo: string; hastaCuando: string; formaCobro: string }[]
  ) => void;
  activateFinanciadorConvenido: (financiadorId: string, efectorIds: string[]) => void;
  updateConfig: (patch: Partial<AppState['config']>) => void;
  updateCategoryPhase: (categoria: CategoriaMs, fase: 1 | 2 | 0) => void;
  resolveAlert: (alertId: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || !parsed.efectores || !parsed.financiadores) return INITIAL_STATE;
    return parsed;
  } catch {
    return INITIAL_STATE;
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(loadState);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors in sandbox
    }
  }, [state]);

  const activeRole = useMemo(
    () => ROLES.find((r) => r.id === state.activeRoleId) || ROLES[0],
    [state.activeRoleId]
  );

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, tone, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const mutateWithAudit = useCallback(
    (
      updater: (prev: AppState) => AppState,
      audit: { accion: string; entidad: string; detalle: string; valorAnterior?: string; valorNuevo?: string }
    ) => {
      setState((prev) => {
        const role = ROLES.find((r) => r.id === prev.activeRoleId) || ROLES[0];
        const next = updater(prev);
        return {
          ...next,
          lastSavedAt: `Guardado ${nowTimestampAR().split(' ')[1]}`,
          auditLog: [
            {
              id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              fechaHora: nowTimestampAR(),
              usuario: role.userName,
              rol: role.label,
              accion: audit.accion,
              entidad: audit.entidad,
              detalle: audit.detalle,
              valorAnterior: audit.valorAnterior,
              valorNuevo: audit.valorNuevo,
              ip: '10.24.2.10',
            },
            ...next.auditLog,
          ],
        };
      });
    },
    []
  );

  const setRole = useCallback(
    (roleId: RoleId) => {
      const role = ROLES.find((r) => r.id === roleId);
      setState((prev) => ({
        ...prev,
        activeRoleId: roleId,
      }));
      if (role) pushToast(`Rol activo: ${role.label} (${role.userName})`, 'info');
    },
    [pushToast]
  );

  const navigate = useCallback<AppContextValue['navigate']>((screen, options) => {
    setState((prev) => ({
      ...prev,
      activeScreen: screen,
      selectedFinanciadorId: options?.financiadorId ?? prev.selectedFinanciadorId,
      selectedMsId: options?.msId ?? prev.selectedMsId,
      selectedRequestId: options?.requestId ?? prev.selectedRequestId,
      selectedBatchId: options?.batchId ?? prev.selectedBatchId,
      selectedNovedadId: options?.novedadId ?? prev.selectedNovedadId,
      matrixFilter: options?.matrixFilter !== undefined ? options.matrixFilter : prev.matrixFilter,
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const resetDemo = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_STATE);
    pushToast('Datos de simulación restablecidos al estado inicial del RFP.', 'info');
  }, [pushToast]);

  const getEfectorName = useCallback(
    (efectorId: string) => state.efectores.find((e) => e.id === efectorId)?.nombre || efectorId,
    [state.efectores]
  );

  const getFinanciadorName = useCallback(
    (financiadorId: string) =>
      state.financiadores.find((f) => f.id === financiadorId)?.denominacionComercial || financiadorId,
    [state.financiadores]
  );

  const resolveNomencladorDiff = useCallback<AppContextValue['resolveNomencladorDiff']>(
    (nomencladorId, diffId, resolucion) => {
      mutateWithAudit(
        (prev) => ({
          ...prev,
          nomencladores: prev.nomencladores.map((nom) =>
            nom.id !== nomencladorId
              ? nom
              : {
                  ...nom,
                  diferencias: nom.diferencias.map((d) =>
                    d.id === diffId ? { ...d, resuelto: true, resolucion } : d
                  ),
                }
          ),
        }),
        {
          accion: 'Resolución de aviso de nomenclador',
          entidad: nomencladorId,
          detalle: `Aviso resuelto: ${resolucion}`,
        }
      );
      pushToast('Aviso resuelto y documentado en el historial.');
    },
    [mutateWithAudit, pushToast]
  );

  const approveNomencladorVersion = useCallback(
    (nomencladorId: string) => {
      mutateWithAudit(
        (prev) => ({
          ...prev,
          nomencladores: prev.nomencladores.map((n) =>
            n.id === nomencladorId ? { ...n, estado: 'Vigente' } : n
          ),
          tasks: prev.tasks.map((t) =>
            t.screen === 'P-04' && t.entityId === nomencladorId ? { ...t, completada: true } : t
          ),
        }),
        {
          accion: 'Aprobación de versión de nomenclador',
          entidad: 'Nomenclador Bioquímico · Edición 2027',
          detalle: 'Versión aprobada y habilitada. Coexiste con Edición 2024 según convenio.',
          valorAnterior: 'En validación',
          valorNuevo: 'Vigente',
        }
      );
      pushToast('Nomenclador Bioquímico Edición 2027 aprobado y vigente.');
    },
    [mutateWithAudit, pushToast]
  );

  const returnNomencladorVersion = useCallback(
    (nomencladorId: string, observacion: string) => {
      mutateWithAudit(
        (prev) => prev,
        {
          accion: 'Devolución con observaciones',
          entidad: nomencladorId,
          detalle: observacion || 'Se solicitaron aclaraciones sobre diferencias detectadas.',
        }
      );
      pushToast('Versión devuelta con observaciones al analista.', 'warning');
    },
    [mutateWithAudit, pushToast]
  );

  const addRequestComment = useCallback(
    (requestId: string, texto: string) => {
      mutateWithAudit(
        (prev) => {
          const role = ROLES.find((r) => r.id === prev.activeRoleId) || ROLES[0];
          const today = nowTimestampAR().split(' ')[0].slice(0, 5);
          return {
            ...prev,
            msRequests: prev.msRequests.map((req) =>
              req.id === requestId
                ? {
                    ...req,
                    comentarios: [
                      { id: `c-${Date.now()}`, fecha: `${today}/2027`, autor: role.shortLabel, texto },
                      ...req.comentarios,
                    ],
                  }
                : req
            ),
          };
        },
        {
          accion: 'Comentario en solicitud',
          entidad: requestId,
          detalle: texto,
        }
      );
      pushToast('Comentario agregado a la solicitud.');
    },
    [mutateWithAudit, pushToast]
  );

  const advanceMsRequestStage = useCallback(
    (requestId: string, note?: string) => {
      mutateWithAudit(
        (prev) => {
          const role = ROLES.find((r) => r.id === prev.activeRoleId) || ROLES[0];
          const order: MsRequest['etapa'][] = [
            'Enviada',
            'Evaluación médica',
            'Convenios en curso',
            'Aprobación',
            'Homologación',
            'Disponible',
          ];
          return {
            ...prev,
            msRequests: prev.msRequests.map((req) => {
              if (req.id !== requestId) return req;
              const idx = order.indexOf(req.etapa);
              const nextStage = idx >= 0 && idx < order.length - 1 ? order[idx + 1] : req.etapa;
              const nextResp =
                nextStage === 'Evaluación médica'
                  ? 'Gerencia Médica'
                  : nextStage === 'Convenios en curso'
                  ? 'Sector Convenios GO'
                  : nextStage === 'Aprobación'
                  ? 'Responsable de Convenios'
                  : nextStage === 'Homologación'
                  ? 'Referentes de Efector'
                  : 'Completado';
              return {
                ...req,
                etapa: nextStage,
                responsableActual: nextResp,
                evaluacionMedicaNota: nextStage === 'Convenios en curso' && note ? note : req.evaluacionMedicaNota,
                comentarios: [
                  {
                    id: `c-${Date.now()}`,
                    fecha: nowTimestampAR().split(' ')[0],
                    autor: role.shortLabel,
                    texto: note || `Avance de etapa: ${req.etapa} → ${nextStage}.`,
                  },
                  ...req.comentarios,
                ],
              };
            }),
          };
        },
        {
          accion: 'Avance de etapa en solicitud',
          entidad: requestId,
          detalle: note || 'Transición de etapa registrada en el flujo de aprobación.',
        }
      );
      pushToast(`Solicitud ${requestId} avanzada a la siguiente etapa.`);
    },
    [mutateWithAudit, pushToast]
  );

  const createMsRequest = useCallback<AppContextValue['createMsRequest']>(
    (payload) => {
      const id = `S-2027-${String(149 + state.msRequests.length).padStart(4, '0')}`;
      const efectorId = activeRole.efectorId || 'ef-norte';
      const newReq: MsRequest = {
        id,
        titulo: payload.nombrePropuesto,
        efectorId,
        codigoLocalOrigen: payload.codigoLocalOrigen,
        tipoSolicitud: 'Alta',
        maestrosAfectados: payload.maestrosAfectados,
        servicio: payload.servicio,
        condicionConvenio: payload.condicionConvenio,
        motivo: payload.motivo,
        nombrePropuesto: payload.nombrePropuesto,
        etapa: 'Evaluación médica',
        responsableActual: 'Gerencia Médica',
        fechaEnvio: '2027-04-23',
        diasTranscurridos: 0,
        practicasParecidas: payload.practicasParecidas,
        justificacionNoDuplicado: payload.justificacionNoDuplicado,
        adjuntos: [],
        creadoPor: activeRole.userName,
        comentarios: [
          {
            id: `c-${Date.now()}`,
            fecha: '23/04/2027',
            autor: activeRole.shortLabel,
            texto: `Solicitud creada${payload.codigoLocalOrigen ? ` desde código local ${payload.codigoLocalOrigen}` : ''}.`,
          },
        ],
      };

      mutateWithAudit(
        (prev) => ({
          ...prev,
          selectedRequestId: id,
          msRequests: [newReq, ...prev.msRequests],
          unmappedCodes: payload.codigoLocalOrigen
            ? prev.unmappedCodes.map((uc) =>
                uc.codigoInterno === payload.codigoLocalOrigen && uc.efectorId === efectorId
                  ? { ...uc, estadoGestion: 'Falta en el maestro', solicitudId: id }
                  : uc
              )
            : prev.unmappedCodes,
        }),
        {
          accion: 'Nueva solicitud de alta MS',
          entidad: id,
          detalle: `${payload.nombrePropuesto} (${getEfectorName(efectorId)}).`,
        }
      );
      pushToast(`Solicitud ${id} enviada a Evaluación Médica.`);
      return newReq;
    },
    [state.msRequests.length, activeRole, mutateWithAudit, getEfectorName, pushToast]
  );

  const updateMsHomologacion = useCallback<AppContextValue['updateMsHomologacion']>(
    (msId, efectorId, patch, auditDetail) => {
      mutateWithAudit(
        (prev) => ({
          ...prev,
          medicalServices: prev.medicalServices.map((ms) =>
            ms.id !== msId
              ? ms
              : {
                  ...ms,
                  operativaPorEfector: ms.operativaPorEfector.map((op) =>
                    op.efectorId === efectorId ? { ...op, ...patch, bajaEnHis: patch.codigoLocal ? false : op.bajaEnHis } : op
                  ),
                }
          ),
        }),
        {
          accion: 'Actualización de homologación MS',
          entidad: `${msId} · ${getEfectorName(efectorId)}`,
          detalle: auditDetail || `Estado: ${patch.estadoHomologacion || 'actualizado'} ${patch.codigoLocal ? `(${patch.codigoLocal})` : ''}`,
        }
      );
      pushToast(`Homologación guardada en ${getEfectorName(efectorId)}.`);
    },
    [mutateWithAudit, getEfectorName, pushToast]
  );

  const updateFinanciadorEfector = useCallback<AppContextValue['updateFinanciadorEfector']>(
    (financiadorId, efectorId, patch, auditDetail) => {
      mutateWithAudit(
        (prev) => ({
          ...prev,
          financiadores: prev.financiadores.map((f) =>
            f.id !== financiadorId
              ? f
              : {
                  ...f,
                  estadosPorEfector: f.estadosPorEfector.map((e) =>
                    e.efectorId === efectorId ? { ...e, ...patch } : e
                  ),
                }
          ),
        }),
        {
          accion: 'Actualización de financiador por efector',
          entidad: `${getFinanciadorName(financiadorId)} · ${getEfectorName(efectorId)}`,
          detalle: auditDetail || 'Vínculo o estado actualizado.',
        }
      );
      pushToast('Cambio guardado en matriz de financiadores.');
    },
    [mutateWithAudit, getFinanciadorName, getEfectorName, pushToast]
  );

  const bulkLinkFinanciadoresByCuit = useCallback(
    (efectorId: string, financiadorIds: string[]) => {
      mutateWithAudit(
        (prev) => ({
          ...prev,
          financiadores: prev.financiadores.map((f) => {
            if (!financiadorIds.includes(f.id)) return f;
            return {
              ...f,
              estadosPorEfector: f.estadosPorEfector.map((e) => {
                if (e.efectorId !== efectorId || !e.sugerenciaCuit) return e;
                return {
                  ...e,
                  codigoHis: e.sugerenciaCuit.codigo,
                  hisNombre: e.sugerenciaCuit.descripcion,
                  hisEstado: 'Activo',
                  confirmacion: 'Confirmado',
                  sugerenciaCuit: undefined,
                };
              }),
            };
          }),
        }),
        {
          accion: 'Vinculación masiva por CUIT',
          entidad: getEfectorName(efectorId),
          detalle: `${financiadorIds.length} financiadores vinculados con coincidencia única por CUIT.`,
        }
      );
      pushToast(`${financiadorIds.length} financiadores vinculados por CUIT correctamente.`);
    },
    [mutateWithAudit, getEfectorName, pushToast]
  );

  const updateUnmappedCode = useCallback<AppContextValue['updateUnmappedCode']>(
    (codeId, patch) => {
      mutateWithAudit(
        (prev) => ({
          ...prev,
          unmappedCodes: prev.unmappedCodes.map((uc) => (uc.id === codeId ? { ...uc, ...patch } : uc)),
        }),
        {
          accion: 'Gestión de código local sin homologar',
          entidad: codeId,
          detalle: `Estado: ${patch.estadoGestion || 'sin cambio'}${patch.observaciones ? ` · "${patch.observaciones}"` : ''}`,
        }
      );
      pushToast('Estado guardado.');
    },
    [mutateWithAudit, pushToast]
  );

  const saveBillingRule = useCallback<AppContextValue['saveBillingRule']>(
    (rule, closeRuleId, closeDate) => {
      const id = `rule-${Date.now()}`;
      const newRule: BillingRule = {
        ...rule,
        id,
        registradaEl: '2027-04-23',
        registradaPor: activeRole.userName,
      };
      mutateWithAudit(
        (prev) => ({
          ...prev,
          billingRules: [
            newRule,
            ...prev.billingRules.map((r) =>
              closeRuleId && r.id === closeRuleId && closeDate
                ? { ...r, vigenciaHasta: closeDate }
                : r
            ),
          ],
        }),
        {
          accion: closeRuleId ? 'Alta de excepción con cierre de anterior' : 'Alta de excepción de facturación',
          entidad: rule.codigoRegla || id,
          detalle: `${rule.descripcionCorta || 'Regla contextual'} (vigencia desde ${rule.vigenciaDesde}).${closeRuleId ? ` Cierre automático de ${closeRuleId} al ${closeDate}.` : ''}`,
        }
      );
      pushToast(`Excepción ${rule.codigoRegla || ''} guardada y disponible en el simulador.`);
    },
    [activeRole.userName, mutateWithAudit, pushToast]
  );

  const approveMassPriceBatch = useCallback(
    (batchId: string) => {
      const batch = state.massPriceBatches.find((b) => b.id === batchId);
      if (!batch) return;
      if (batch.preparadoPor === activeRole.userName) {
        pushToast('Separación de funciones: quien preparó el aumento no puede aprobarlo.', 'error');
        return;
      }
      const newEnvId = `ENV-2027-03${13 + state.integrationBatches.length}`;
      mutateWithAudit(
        (prev) => ({
          ...prev,
          massPriceBatches: prev.massPriceBatches.map((b) =>
            b.id === batchId ? { ...b, estado: 'Enviada a HIS', aprobadoPor: activeRole.userName } : b
          ),
          tasks: prev.tasks.map((t) =>
            t.screen === 'P-12' && t.entityId === batchId ? { ...t, completada: true } : t
          ),
          convenios: prev.convenios.map((c) =>
            c.financiadorId === batch.financiadorId
              ? { ...c, valorUH: batch.uhNuevo, valorUG: batch.ugNuevo }
              : c
          ),
          integrationBatches: [
            {
              id: newEnvId,
              descripcion: `Actualización ${batch.porcentaje}% ${getFinanciadorName(batch.financiadorId)} · vigencia ${batch.vigenciaDesde.split('-').reverse().join('/')}`,
              financiadorId: batch.financiadorId,
              vigenciaDesde: batch.vigenciaDesde,
              version: 15,
              fechaEnvio: '2027-04-23',
              diasParaVigencia: 8,
              efectores: prev.efectores
                .filter((e) => e.id !== 'ef-imagenes')
                .map((e) => ({
                  efectorId: e.id,
                  registrosTotal: batch.seActualizan,
                  registrosAceptados: batch.seActualizan,
                  estado: 'Confirmado' as const,
                  ultimoEvento: nowTimestampAR().split(' ')[1],
                  rechazos: [],
                })),
            },
            ...prev.integrationBatches,
          ],
        }),
        {
          accion: 'Aprobación de actualización masiva',
          entidad: batchId,
          detalle: `+${batch.porcentaje}% aprobado por ${activeRole.userName}. Envío ${newEnvId} disparado a 6 HIS.`,
          valorAnterior: `UH $${batch.uhActual} / UG $${batch.ugActual}`,
          valorNuevo: `UH $${batch.uhNuevo} / UG $${batch.ugNuevo}`,
        }
      );
      pushToast(`Aumento aprobado. Nueva grilla creada y envío ${newEnvId} programado a los HIS.`);
    },
    [state.massPriceBatches, state.integrationBatches.length, activeRole.userName, mutateWithAudit, getFinanciadorName, pushToast]
  );

  const createMassPriceBatch = useCallback(
    (batch: MassPriceBatch) => {
      mutateWithAudit(
        (prev) => ({
          ...prev,
          massPriceBatches: [batch, ...prev.massPriceBatches],
        }),
        {
          accion: 'Envío de actualización masiva a aprobación',
          entidad: batch.id,
          detalle: `${batch.convenioNombre}: +${batch.porcentaje}% desde ${batch.vigenciaDesde}.`,
        }
      );
      pushToast('Vista previa enviada a aprobación del Responsable de Convenios.');
    },
    [mutateWithAudit, pushToast]
  );

  const resolveIntegrationRejection = useCallback(
    (batchId: string, efectorId: string, codigo?: string) => {
      mutateWithAudit(
        (prev) => ({
          ...prev,
          integrationBatches: prev.integrationBatches.map((batch) => {
            if (batch.id !== batchId) return batch;
            return {
              ...batch,
              efectores: batch.efectores.map((ef) => {
                if (ef.efectorId !== efectorId) return ef;
                const updatedRej = ef.rechazos.map((r) =>
                  !codigo || r.codigo === codigo ? { ...r, resuelto: true } : r
                );
                const pendingCount = updatedRej.filter((r) => !r.resuelto).length;
                return {
                  ...ef,
                  rechazos: updatedRej,
                  registrosAceptados: ef.registrosTotal - pendingCount,
                  estado: pendingCount === 0 ? 'Confirmado' : 'Error parcial',
                  ultimoEvento: `Reintento OK · ${nowTimestampAR().split(' ')[1]}`,
                };
              }),
            };
          }),
        }),
        {
          accion: codigo ? 'Alta de código y reintento ACK' : 'Reintento masivo de registros rechazados',
          entidad: `${batchId} · ${getEfectorName(efectorId)}`,
          detalle: codigo ? `Código ${codigo} dado de alta y reenviado sin duplicar.` : 'Se reintentaron todos los registros rechazados y el HIS confirmó recepción (ACK).',
        }
      );
      pushToast(codigo ? `Código ${codigo} dado de alta y confirmado por el HIS.` : 'Registros rechazados reenviados y confirmados (ACK).');
    },
    [mutateWithAudit, getEfectorName, pushToast]
  );

  const retryWaitingEfector = useCallback(
    (batchId: string, efectorId: string) => {
      mutateWithAudit(
        (prev) => ({
          ...prev,
          integrationBatches: prev.integrationBatches.map((batch) => {
            if (batch.id !== batchId) return batch;
            return {
              ...batch,
              efectores: batch.efectores.map((ef) =>
                ef.efectorId !== efectorId
                  ? ef
                  : {
                      ...ef,
                      estado: 'Confirmado',
                      registrosAceptados: ef.registrosTotal,
                      ultimoEvento: `ACK recibido · ${nowTimestampAR().split(' ')[1]}`,
                    }
              ),
            };
          }),
        }),
        {
          accion: 'Confirmación ACK recibida',
          entidad: `${batchId} · ${getEfectorName(efectorId)}`,
          detalle: 'Reintento completado exitosamente.',
        }
      );
      pushToast(`${getEfectorName(efectorId)} confirmó la recepción del envío.`);
    },
    [mutateWithAudit, getEfectorName, pushToast]
  );

  const confirmNovedadRead = useCallback(
    (novedadId: string, efectorId: string) => {
      mutateWithAudit(
        (prev) => ({
          ...prev,
          novedades: prev.novedades.map((nov) =>
            nov.id !== novedadId
              ? nov
              : {
                  ...nov,
                  confirmaciones: nov.confirmaciones.map((c) =>
                    c.efectorId === efectorId
                      ? { ...c, leida: true, fechaLectura: nowTimestampAR().slice(0, 11) }
                      : c
                  ),
                }
          ),
        }),
        {
          accion: 'Lectura de novedad',
          entidad: `${novedadId} · ${getEfectorName(efectorId)}`,
          detalle: 'Referente confirmó lectura de la comunicación.',
        }
      );
      pushToast(`Lectura registrada para ${getEfectorName(efectorId)}.`);
    },
    [mutateWithAudit, getEfectorName, pushToast]
  );

  const confirmNovedadLoad = useCallback(
    (novedadId: string, efectorId: string) => {
      mutateWithAudit(
        (prev) => ({
          ...prev,
          novedades: prev.novedades.map((nov) =>
            nov.id !== novedadId
              ? nov
              : {
                  ...nov,
                  confirmaciones: nov.confirmaciones.map((c) =>
                    c.efectorId === efectorId
                      ? { ...c, leida: true, cargada: true, fechaCarga: nowTimestampAR().slice(0, 11) }
                      : c
                  ),
                }
          ),
        }),
        {
          accion: 'Confirmación de carga en HIS',
          entidad: `${novedadId} · ${getEfectorName(efectorId)}`,
          detalle: 'El efector confirmó la carga y queda habilitado para operar.',
        }
      );
      pushToast(`Carga en HIS confirmada para ${getEfectorName(efectorId)}.`);
    },
    [mutateWithAudit, getEfectorName, pushToast]
  );

  const sendNovedadReminders = useCallback(
    (novedadId: string) => {
      mutateWithAudit(
        (prev) => prev,
        {
          accion: 'Recordatorio a efectores pendientes',
          entidad: novedadId,
          detalle: 'Se envió recordatorio automático a los referentes sin confirmación.',
        }
      );
      pushToast('Recordatorio enviado a los efectores pendientes.');
    },
    [mutateWithAudit, pushToast]
  );

  const createNovedad = useCallback<AppContextValue['createNovedad']>(
    (payload) => {
      const id = `N-2027-00${58 + state.novedades.length}`;
      const newNov: Novedad = {
        ...payload,
        id,
        emitidaEl: '2027-04-23',
        estado: 'Publicada',
        confirmaciones: state.efectores
          .filter((e) => e.id !== 'ef-imagenes')
          .map((e) => ({ efectorId: e.id, leida: false, cargada: false })),
      };
      mutateWithAudit(
        (prev) => ({
          ...prev,
          selectedNovedadId: id,
          novedades: [newNov, ...prev.novedades],
        }),
        {
          accion: 'Emisión de nueva novedad',
          entidad: id,
          detalle: `${payload.titulo} (${payload.tipo})`,
        }
      );
      pushToast(`Novedad ${id} publicada a todos los efectores adheridos.`);
    },
    [state.novedades.length, state.efectores, mutateWithAudit, pushToast]
  );

  const absorbPlan = useCallback<AppContextValue['absorbPlan']>(
    (financiadorId, planAbsorbidoId, planReceptorId, fechaDesde) => {
      const planAbs = state.planes.find((p) => p.id === planAbsorbidoId);
      const planRec = state.planes.find((p) => p.id === planReceptorId);
      if (!planAbs || !planRec) return;
      mutateWithAudit(
        (prev) => ({
          ...prev,
          planes: prev.planes.map((p) => {
            if (p.id === planAbsorbidoId) {
              return {
                ...p,
                estado: 'Inactivo',
                absorbidoPorPlanId: planReceptorId,
                vigenciaHasta: fechaDesde,
                motivoBaja: `Absorbido por ${planRec.nombre} desde ${fechaDesde.split('-').reverse().join('/')}`,
              };
            }
            if (p.id === planReceptorId) {
              return {
                ...p,
                absorbeAPlanIds: Array.from(new Set([...(p.absorbeAPlanIds || []), planAbsorbidoId])),
              };
            }
            return p;
          }),
        }),
        {
          accion: 'Absorción de plan',
          entidad: `${planAbs.nombre} → ${planRec.nombre}`,
          detalle: `${getFinanciadorName(financiadorId)} · vigencia ${fechaDesde}.`,
        }
      );
      pushToast(`Absorción registrada: ${planAbs.nombre} → ${planRec.nombre}.`);
    },
    [state.planes, mutateWithAudit, getFinanciadorName, pushToast]
  );

  const inactivateFinanciador = useCallback<AppContextValue['inactivateFinanciador']>(
    (financiadorId, motivo, fechaBaja, efectoresAlcanzados, gruposEnCurso) => {
      mutateWithAudit(
        (prev) => ({
          ...prev,
          financiadores: prev.financiadores.map((f) =>
            f.id !== financiadorId
              ? f
              : {
                  ...f,
                  estadoGrupo: efectoresAlcanzados.includes('todos') ? 'Inactivo' : f.estadoGrupo,
                  estadosPorEfector: f.estadosPorEfector.map((e) =>
                    efectoresAlcanzados.includes('todos') || efectoresAlcanzados.includes(e.efectorId)
                      ? { ...e, estado: 'Inactivo' }
                      : e
                  ),
                  excepcionesBaja: {
                    motivo,
                    fechaBaja,
                    efectoresAlcanzados,
                    gruposEnCurso,
                    notificacionLegales: 'Carta documento registrada · Pendiente firma',
                  },
                }
          ),
          novedades: [
            {
              id: `N-2027-00${58 + prev.novedades.length}`,
              tipo: 'Inactivación de financiador (URGENTE)',
              titulo: `Baja ${getFinanciadorName(financiadorId)} desde ${fechaBaja.split('-').reverse().join('/')}`,
              financiadorId,
              emitidaEl: '2027-04-23',
              vigenciaDesde: fechaBaja,
              urgente: true,
              estado: 'Publicada',
              queCambia: `Inactivación lógica por motivo: ${motivo}. Los planes se inactivan en cascada.`,
              queHacer: 'Detener emisión de turnos y órdenes nuevas salvo los grupos en curso detallados.',
              excepciones: gruposEnCurso.map((g) => `${g.grupo} (${g.hastaCuando} · ${g.formaCobro})`).join(' | '),
              contacto: 'Gerencia GO / Legales y Cobranzas',
              confirmaciones: prev.efectores
                .filter((e) => e.id !== 'ef-imagenes')
                .map((e) => ({ efectorId: e.id, leida: false, cargada: false })),
            },
            ...prev.novedades,
          ],
        }),
        {
          accion: 'Inactivación de financiador con pacientes en curso',
          entidad: getFinanciadorName(financiadorId),
          detalle: `Motivo: ${motivo}. Fecha: ${fechaBaja}. ${gruposEnCurso.length} grupos exceptuados.`,
        }
      );
      pushToast(`Financiador inactivado desde ${fechaBaja.split('-').reverse().join('/')} y novedad urgente publicada.`, 'warning');
    },
    [mutateWithAudit, getFinanciadorName, pushToast]
  );

  const activateFinanciadorConvenido = useCallback(
    (financiadorId: string, efectorIds: string[]) => {
      mutateWithAudit(
        (prev) => ({
          ...prev,
          financiadores: prev.financiadores.map((f) =>
            f.id !== financiadorId
              ? f
              : {
                  ...f,
                  estadoGrupo: 'Activo',
                  condicionGrupo: 'Convenido',
                  estadosPorEfector: f.estadosPorEfector.map((e) =>
                    efectorIds.includes(e.efectorId)
                      ? { ...e, estado: 'Activo', condicion: 'Convenido', confirmacion: 'Pendiente' }
                      : e
                  ),
                }
          ),
        }),
        {
          accion: 'Validación Gerencia GO · Paso a Convenido',
          entidad: getFinanciadorName(financiadorId),
          detalle: `Habilitado como Convenido en ${efectorIds.length} efectores.`,
        }
      );
      pushToast(`${getFinanciadorName(financiadorId)} validado como Convenido.`);
    },
    [mutateWithAudit, getFinanciadorName, pushToast]
  );

  const updateConfig = useCallback(
    (patch: Partial<AppState['config']>) => {
      mutateWithAudit(
        (prev) => ({ ...prev, config: { ...prev.config, ...patch } }),
        {
          accion: 'Actualización de configuración',
          entidad: 'Parámetros globales',
          detalle: JSON.stringify(patch),
        }
      );
      pushToast('Configuración guardada.');
    },
    [mutateWithAudit, pushToast]
  );

  const updateCategoryPhase = useCallback(
    (categoria: CategoriaMs, fase: 1 | 2 | 0) => {
      mutateWithAudit(
        (prev) => ({
          ...prev,
          config: {
            ...prev.config,
            fasesCategorias: prev.config.fasesCategorias.map((fc) =>
              fc.categoria === categoria ? { ...fc, fase } : fc
            ),
          },
          medicalServices: prev.medicalServices.map((ms) =>
            ms.categoria === categoria ? { ...ms, fase } : ms
          ),
        }),
        {
          accion: 'Cambio de fase por categoría',
          entidad: categoria,
          detalle: `Asignada a ${fase === 0 ? 'Sin fase' : `Fase ${fase}`}.`,
        }
      );
      pushToast(`${categoria} asignada a ${fase === 0 ? 'Sin fase' : `Fase ${fase}`}.`);
    },
    [mutateWithAudit, pushToast]
  );

  const resolveAlert = useCallback(
    (alertId: string) => {
      setState((prev) => ({
        ...prev,
        alerts: prev.alerts.map((a) => (a.id === alertId ? { ...a, resuelta: true } : a)),
      }));
    },
    []
  );

  return (
    <AppContext.Provider
      value={{
        state,
        activeRole,
        toasts,
        dismissToast,
        pushToast,
        setRole,
        navigate,
        resetDemo,
        getEfectorName,
        getFinanciadorName,
        resolveNomencladorDiff,
        approveNomencladorVersion,
        returnNomencladorVersion,
        addRequestComment,
        advanceMsRequestStage,
        createMsRequest,
        updateMsHomologacion,
        updateFinanciadorEfector,
        bulkLinkFinanciadoresByCuit,
        updateUnmappedCode,
        saveBillingRule,
        approveMassPriceBatch,
        createMassPriceBatch,
        resolveIntegrationRejection,
        retryWaitingEfector,
        confirmNovedadRead,
        confirmNovedadLoad,
        sendNovedadReminders,
        createNovedad,
        absorbPlan,
        inactivateFinanciador,
        activateFinanciadorConvenido,
        updateConfig,
        updateCategoryPhase,
        resolveAlert,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppStore() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppStore must be used inside AppProvider');
  return ctx;
}
