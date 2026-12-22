import type {
  AppState,
  BillingRule,
  Financiador,
  Plan,
} from '../types/domain';

export interface PrecedenceEvaluation {
  nivel: string;
  orden: number;
  regla?: BillingRule;
  resultado: 'Se aplica' | 'Descartada: menos específica' | 'Reemplazada' | 'Sin regla';
  detalle: string;
}

export interface SimulationResult {
  habilitado: boolean;
  motivoBloqueo?: string;
  financiador?: Financiador;
  plan?: Plan;
  planEfectivo?: Plan;
  notaAbsorcion?: string;
  reglaAplicada?: BillingRule;
  nomencladorEdicion: string;
  autorizacion: string;
  noSeFactura: boolean;
  renglones: {
    billingCode: string;
    descripcion: string;
    cantidad: number;
    honorarios: number;
    gastos: number;
    total: number;
  }[];
  totalHonorarios: number;
  totalGastos: number;
  totalGeneral: number;
  evaluacion: PrecedenceEvaluation[];
  faltanValores: string[];
}

function isDateWithin(date: string, from: string, to?: string): boolean {
  if (date < from) return false;
  if (to && date > to) return false;
  return true;
}

export function simulateBilling(
  state: AppState,
  params: {
    msId: string;
    financiadorId: string;
    planId: string;
    efectorId: string;
    fechaPrestacion: string;
    asOfRegistroDate?: string; // CU-12 snapshot reconstruction
  }
): SimulationResult {
  const financiador = state.financiadores.find((f) => f.id === params.financiadorId);
  const originalPlan = state.planes.find((p) => p.id === params.planId);
  const efector = state.efectores.find((e) => e.id === params.efectorId);
  const ms = state.medicalServices.find((m) => m.id === params.msId);

  const emptyResult: SimulationResult = {
    habilitado: false,
    financiador,
    plan: originalPlan,
    nomencladorEdicion: 'Nomenclador Propio GO · 2027',
    autorizacion: '—',
    noSeFactura: false,
    renglones: [],
    totalHonorarios: 0,
    totalGastos: 0,
    totalGeneral: 0,
    evaluacion: [],
    faltanValores: [],
  };

  if (!financiador || !ms || !efector) {
    return { ...emptyResult, motivoBloqueo: 'Seleccioná práctica, financiador y efector válidos.' };
  }

  // Check financiador inactivation (CU-09)
  if (
    financiador.excepcionesBaja &&
    params.fechaPrestacion >= financiador.excepcionesBaja.fechaBaja
  ) {
    const reaches =
      financiador.excepcionesBaja.efectoresAlcanzados.includes('todos') ||
      financiador.excepcionesBaja.efectoresAlcanzados.includes(efector.id);
    if (reaches) {
      return {
        ...emptyResult,
        motivoBloqueo: `Financiador inactivo desde ${financiador.excepcionesBaja.fechaBaja.split('-').reverse().join('/')} (${financiador.excepcionesBaja.motivo}). Solo aplican grupos en curso exceptuados.`,
      };
    }
  }

  const effEstado = financiador.estadosPorEfector.find((e) => e.efectorId === efector.id);
  if (effEstado?.estado === 'Inactivo') {
    return {
      ...emptyResult,
      motivoBloqueo: `${financiador.denominacionComercial} figura Inactivo en ${efector.nombre}.`,
    };
  }
  if (effEstado?.estado === 'Activo por derivación' && ms.categoria !== 'Cardiología') {
    return {
      ...emptyResult,
      motivoBloqueo: `${efector.nombre} opera ${financiador.denominacionComercial} solo por derivación (${effEstado.alcanceDerivacion || 'alcance restringido'}). Práctica no habilitada.`,
    };
  }

  // Check plan absorption (CU-08)
  let planEfectivo = originalPlan;
  let notaAbsorcion: string | undefined;
  if (
    originalPlan?.absorbidoPorPlanId &&
    originalPlan.vigenciaHasta &&
    params.fechaPrestacion > originalPlan.vigenciaHasta
  ) {
    const receptor = state.planes.find((p) => p.id === originalPlan.absorbidoPorPlanId);
    if (receptor) {
      planEfectivo = receptor;
      notaAbsorcion = `${originalPlan.nombre} fue absorbido por ${receptor.nombre} a partir del ${receptor.vigenciaDesde.split('-').reverse().join('/')}.`;
    }
  }

  const effectivePlanId = planEfectivo?.id || params.planId;

  // Filter rules active on fechaPrestacion AND known on asOfRegistroDate (CU-12)
  const candidateRules = state.billingRules.filter((r) => {
    if (r.msId !== ms.id) return false;
    if (r.estado === 'Pendiente aprobación') return false;
    if (!isDateWithin(params.fechaPrestacion, r.vigenciaDesde, r.vigenciaHasta)) return false;
    if (params.asOfRegistroDate && r.registradaEl > params.asOfRegistroDate) return false;
    return true;
  });

  // 4-level precedence + Regla base
  const l1 = candidateRules.find(
    (r) => !r.esBase && r.financiadorId === financiador.id && r.efectorId === efector.id && r.planId === effectivePlanId
  );
  const l2 = candidateRules.find(
    (r) => !r.esBase && r.financiadorId === financiador.id && r.efectorId === efector.id && !r.planId
  );
  const l3 = candidateRules.find(
    (r) => !r.esBase && r.financiadorId === financiador.id && !r.efectorId && r.planId === effectivePlanId
  );
  const l4 = candidateRules.find(
    (r) => !r.esBase && r.financiadorId === financiador.id && !r.efectorId && !r.planId
  );
  const base = candidateRules.find((r) => r.esBase) || state.billingRules.find((r) => r.msId === ms.id && r.esBase);

  const winner = l1 || l2 || l3 || l4 || base;

  const evalStatus = (rule: BillingRule | undefined, isBase = false): PrecedenceEvaluation['resultado'] => {
    if (!rule) return 'Sin regla';
    if (winner?.id === rule.id) return 'Se aplica';
    if (isBase) return 'Reemplazada';
    return 'Descartada: menos específica';
  };

  const describeRule = (r?: BillingRule) => {
    if (!r) return 'No hay';
    if (r.esBase) return `${r.renglones.length} renglones (regla base v${r.version})`;
    const label = r.codigoRegla ? `${r.codigoRegla} · ` : '';
    return `${label}${r.descripcionCorta || r.renglones.map((l) => l.billingCode).join(' + ')}`;
  };

  const evaluacion: PrecedenceEvaluation[] = [
    { nivel: '1. Efector + plan', orden: 1, regla: l1, resultado: evalStatus(l1), detalle: describeRule(l1) },
    { nivel: '2. Efector', orden: 2, regla: l2, resultado: evalStatus(l2), detalle: describeRule(l2) },
    { nivel: '3. Plan', orden: 3, regla: l3, resultado: evalStatus(l3), detalle: describeRule(l3) },
    { nivel: '4. Financiador', orden: 4, regla: l4, resultado: evalStatus(l4), detalle: describeRule(l4) },
    { nivel: 'Regla base', orden: 5, regla: base, resultado: evalStatus(base, true), detalle: describeRule(base) },
  ];

  // Check active convenio UH/UG values (for base rule pricing)
  const convenio = state.convenios.find((c) => c.financiadorId === financiador.id);
  const isPostIncrease = params.fechaPrestacion >= '2027-05-01';
  const uhValue = convenio ? (isPostIncrease && financiador.id === 'fin-litoral' ? 2322 : convenio.valorUH) : 2150;
  const ugValue = convenio ? (isPostIncrease && financiador.id === 'fin-litoral' ? 1382.4 : convenio.valorUG) : 1280;

  const renglones = (winner?.renglones || []).map((line) => {
    let honorarios = line.honorarios ?? 0;
    let gastos = line.gastos ?? 0;

    if (!line.honorarios && !line.gastos) {
      if (line.uh || line.ug) {
        honorarios = Math.round((line.uh || 0) * uhValue * 100) / 100;
        gastos = Math.round((line.ug || 0) * ugValue * 100) / 100;
      } else {
        const bc = state.billingCodes.find((b) => b.codigo === line.billingCode);
        if (bc) {
          honorarios = bc.honorariosBase;
          gastos = bc.gastosBase;
        }
      }
    }

    const total = (honorarios + gastos) * line.cantidad;
    return {
      billingCode: line.billingCode,
      descripcion: line.descripcion,
      cantidad: line.cantidad,
      honorarios: honorarios * line.cantidad,
      gastos: gastos * line.cantidad,
      total,
    };
  });

  const totalHonorarios = renglones.reduce((s, r) => s + r.honorarios, 0);
  const totalGastos = renglones.reduce((s, r) => s + r.gastos, 0);
  const totalGeneral = totalHonorarios + totalGastos;

  return {
    habilitado: true,
    financiador,
    plan: originalPlan,
    planEfectivo,
    notaAbsorcion,
    reglaAplicada: winner,
    nomencladorEdicion: convenio ? `${convenio.nomenclador} · ${convenio.versionNomenclador}` : 'Propio GO · 2027',
    autorizacion: winner?.autorizacion || 'Con código interno',
    noSeFactura: Boolean(winner?.noSeFactura),
    renglones,
    totalHonorarios,
    totalGastos,
    totalGeneral,
    evaluacion,
    faltanValores: renglones.filter((r) => r.total === 0).map((r) => r.billingCode),
  };
}
