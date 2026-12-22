export type ScreenId =
  | 'P-01'
  | 'P-02'
  | 'P-03'
  | 'P-04'
  | 'P-05'
  | 'P-06'
  | 'P-07'
  | 'P-08'
  | 'P-09'
  | 'P-10'
  | 'P-11'
  | 'P-12'
  | 'P-13'
  | 'P-14'
  | 'P-15'
  | 'CONFIG'
  | 'SECURITY';

export type RoleId =
  | 'responsable_convenios'
  | 'analista_convenios'
  | 'gerencia_go'
  | 'gerencia_medica'
  | 'referente_norte'
  | 'referente_sur'
  | 'facturacion_auditoria'
  | 'cobranzas_legales'
  | 'operador_ti'
  | 'admin_seguridad';

export interface RoleDefinition {
  id: RoleId;
  label: string;
  shortLabel: string;
  userName: string;
  scope: 'Global' | 'Local' | 'Técnico / Global' | 'Sistema';
  efectorId?: string;
  canApproveConvenios: boolean;
  canEditMasters: boolean;
  canValidateGo: boolean;
  canEvalMedical: boolean;
  canOperateIntegration: boolean;
  description: string;
}

export interface Efector {
  id: string;
  nombre: string;
  nombreCorto: string;
  hisProveedor: 'Proveedor A' | 'Proveedor B' | 'Proveedor C';
  canal: 'API' | 'Archivo';
  esInstanciaPrincipal: boolean;
}

export type FinanciadorEstado = 'Activo' | 'Activo por derivación' | 'Inactivo';
export type FinanciadorCondicion = 'Convenido' | 'No convenido';

export interface Plan {
  id: string;
  financiadorId: string;
  codigoInterno: string;
  nombre: string;
  estado: 'Activo' | 'Inactivo';
  prestaciones: string;
  especificaciones: string;
  vacunas: 'Calendario' | 'Calendario y fuera de calendario' | 'No incluye';
  absorbidoPorPlanId?: string;
  absorbeAPlanIds?: string[];
  vigenciaDesde: string;
  vigenciaHasta?: string;
  motivoBaja?: string;
}

export interface FinanciadorEfectorEstado {
  efectorId: string;
  estado: FinanciadorEstado;
  condicion: FinanciadorCondicion;
  desde: string;
  codigoHis: string;
  hisNombre?: string;
  hisEstado?: 'Activo' | 'No figura en HIS';
  confirmacion: 'Confirmado' | 'Pendiente' | '—';
  alcanceDerivacion?: string;
  sugerenciaCuit?: { codigo: string; descripcion: string };
}

export interface Financiador {
  id: string;
  codigoInterno: string;
  razonSocial: string;
  denominacionComercial: string;
  cuit: string;
  tipo:
    | 'Empresa de medicina prepaga'
    | 'Obra social nacional'
    | 'Obra social provincial'
    | 'ART'
    | 'Seguro de salud'
    | 'Financiador público'
    | 'Convenio directo empresarial';
  condicionIva: string;
  modalidad: 'Por prestación' | 'Cápita' | 'Cartera';
  condicionPago: string;
  presentacionFacturas: string;
  clausulaActualizacion: string;
  estadoGrupo: FinanciadorEstado;
  condicionGrupo: FinanciadorCondicion;
  contactos: { nombre: string; cargo: string; email: string; telefono: string }[];
  estadosPorEfector: FinanciadorEfectorEstado[];
  excepcionesBaja?: {
    motivo: string;
    fechaBaja: string;
    efectoresAlcanzados: string[];
    gruposEnCurso: { grupo: string; hastaCuando: string; formaCobro: string }[];
    notificacionLegales?: string;
  };
}

export interface Convenio {
  id: string;
  codigo: string;
  financiadorId: string;
  nombre: string;
  modalidad: string;
  planesIds: string[];
  efectoresIds: string[];
  nomenclador: string;
  versionNomenclador: string;
  vigenciaDesde: string;
  vigenciaHasta: string;
  estado: 'Vigente' | 'Por vencer' | 'Vencido';
  valorUH: number;
  valorUG: number;
}

export interface NomencladorDiffItem {
  id: string;
  codigo: string;
  practica: string;
  valor2024?: string;
  valor2027?: string;
  cambio: 'Unidades' | 'Alta' | 'Baja' | 'Descripción';
  variacionPct?: string;
  impactoMs: boolean;
  impactoTexto: string;
  aviso?: string;
  resolucion?: string;
  resuelto?: boolean;
}

export interface Nomenclador {
  id: string;
  nombre: string;
  edicionActual: string;
  edicionComparada?: string;
  emisor: string;
  tipo: 'Nacional' | 'Propio' | 'Asociación médica';
  esquemaValorizacion: string;
  estado: 'Vigente' | 'En validación' | 'Por vencer' | 'Vencido';
  vigenciaDesde: string;
  vigenciaHasta?: string;
  fuenteAdjunta: string;
  diasParaVencer?: number;
  resumenCambios?: {
    altas: number;
    bajas: number;
    cambianUnidades: number;
    cambianDescripcion: number;
    bloqueantes: number;
  };
  diferencias: NomencladorDiffItem[];
}

export type CategoriaMs = 'Radiografías' | 'Ecografías' | 'Tomografías' | 'Resonancias' | 'Laboratorio' | 'Cardiología' | 'Consultas';

export interface BillingCode {
  id: string;
  codigo: string;
  descripcion: string;
  nomenclador: string;
  tipo: 'Nomenclado' | 'No nomenclado';
  estado: 'Activo' | 'Inactivo';
  categoria: CategoriaMs;
  honorariosBase: number;
  gastosBase: number;
  uh?: number;
  ug?: number;
  esValorFijo?: boolean;
}

export interface RuleLine {
  billingCode: string;
  descripcion: string;
  nomenclador: string;
  cantidad: number;
  honorarios?: number;
  gastos?: number;
  uh?: number;
  ug?: number;
}

export interface BillingRule {
  id: string;
  msId: string;
  esBase: boolean;
  codigoRegla?: string; // e.g., EX-0093
  financiadorId?: string;
  planId?: string;
  efectorId?: string;
  vigenciaDesde: string;
  vigenciaHasta?: string;
  registradaEl: string; // Crucial for CU-12 snapshot reconstruction
  registradaPor: string;
  version: number;
  autorizacion: 'Con código interno' | 'Con código externo' | 'Sin autorización previa' | 'Presupuesto';
  noSeFactura?: boolean;
  descripcionCorta?: string;
  renglones: RuleLine[];
  estado: 'Vigente' | 'Pendiente aprobación' | 'Cerrada';
}

export interface MsOperativaEfector {
  efectorId: string;
  estadoHomologacion: 'Homologado' | 'No realiza' | 'Pendiente';
  codigoLocal?: string;
  descripcionLocal?: string;
  equipamiento?: string;
  informe: 'PACS' | 'HIS' | 'Informe externo' | '—';
  turnos: 'Web' | 'Telefónico' | 'Presencial' | '—';
  resultados: string;
  consentimiento: boolean;
  preparacion?: string;
  bajaEnHis?: boolean;
}

export interface MedicalService {
  id: string;
  codigo: string;
  nombre: string;
  abreviatura: string;
  tipoPrestacion: string;
  categoria: CategoriaMs;
  subcategoria: string;
  fase: 1 | 2 | 0; // 0 = Sin fase
  servicioPropio: boolean;
  nomenclada: boolean;
  condicionConvenio: 'Convenio' | 'A convenir' | 'A presupuestar' | 'Particular';
  estado: 'Activo' | 'Inactivo';
  vigenciaDesde: string;
  reglaBaseVersion: number;
  operativaPorEfector: MsOperativaEfector[];
}

export interface HomologacionSuggestion {
  codigoLocal: string;
  descripcionLocal: string;
  similitud: number;
  motivo: string;
  usos12m: number;
}

export interface LocalUnmappedCode {
  id: string;
  efectorId: string;
  codigoInterno: string;
  descripcionInterna: string;
  usos: number;
  estadoGestion: 'Sin revisar' | 'En análisis' | 'Falta en el maestro' | 'No corresponde';
  observaciones: string;
  solicitudId?: string;
  tipo: 'MS' | 'BC';
}

export interface MsRequestComment {
  id: string;
  fecha: string;
  autor: string;
  texto: string;
}

export interface MsRequest {
  id: string;
  titulo: string;
  efectorId: string;
  codigoLocalOrigen?: string;
  tipoSolicitud: 'Alta' | 'Modificación' | 'Baja';
  maestrosAfectados: 'MS' | 'Billing Code' | 'MS y Billing Code';
  servicio: 'Propio' | 'Derivado';
  condicionConvenio: 'Convenio' | 'A convenir' | 'A presupuestar' | 'Particular';
  motivo: string;
  nombrePropuesto: string;
  etapa: 'Enviada' | 'Evaluación médica' | 'Convenios en curso' | 'Aprobación' | 'Homologación' | 'Disponible' | 'Cerrada';
  responsableActual: string;
  fechaEnvio: string;
  diasTranscurridos: number;
  practicasParecidas: { msCodigo: string; nombre: string; similitud: number }[];
  justificacionNoDuplicado: string;
  adjuntos: string[];
  comentarios: MsRequestComment[];
  creadoPor: string;
  evaluacionMedicaNota?: string;
}

export interface IntegrationRejection {
  codigo: string;
  motivo: string;
  resuelto: boolean;
}

export interface IntegrationEfectorStatus {
  efectorId: string;
  registrosTotal: number;
  registrosAceptados: number;
  estado: 'Confirmado' | 'Error parcial' | 'Esperando' | 'Rechazado';
  ultimoEvento: string;
  intentoActual?: number;
  intentosMax?: number;
  rechazos: IntegrationRejection[];
}

export interface IntegrationBatch {
  id: string;
  descripcion: string;
  financiadorId: string;
  vigenciaDesde: string;
  version: number;
  fechaEnvio: string;
  diasParaVigencia: number;
  efectores: IntegrationEfectorStatus[];
}

export interface NovedadEfectorConfirm {
  efectorId: string;
  leida: boolean;
  fechaLectura?: string;
  cargada: boolean;
  fechaCarga?: string;
  porAck?: boolean;
}

export interface Novedad {
  id: string;
  tipo: string;
  titulo: string;
  financiadorId: string;
  emitidaEl: string;
  vigenciaDesde: string;
  urgente?: boolean;
  estado: 'Publicada' | 'Borrador';
  queCambia: string;
  queHacer: string;
  excepciones: string;
  contacto: string;
  confirmaciones: NovedadEfectorConfirm[];
}

export interface MassPriceProposalItem {
  id: string;
  practica: string;
  calculo: string;
  uh: number;
  ug: number;
  valorFijo?: number;
  actual: number;
  proyectado: number;
  variacionPct: number;
  observacion?: string;
}

export interface MassPriceBatch {
  id: string;
  financiadorId: string;
  convenioNombre: string;
  alcance: string;
  tipoAumento: 'Porcentaje sobre unidades' | 'Nuevo valor de unidad';
  porcentaje: number;
  vigenciaDesde: string;
  uhActual: number;
  uhNuevo: number;
  ugActual: number;
  ugNuevo: number;
  totalValores: number;
  seActualizan: number;
  valorFijoSinCambio: number;
  conObservacion: number;
  motivoRetroactividad?: string;
  requiereGerenciaGo: boolean;
  estado: 'Borrador' | 'Pendiente aprobación' | 'Aprobada' | 'Enviada a HIS';
  preparadoPor: string;
  aprobadoPor?: string;
  items: MassPriceProposalItem[];
}

export interface InboxTask {
  id: string;
  titulo: string;
  origen: string;
  vence: string;
  urgencia: 'alta' | 'media' | 'normal';
  screen: ScreenId;
  entityId?: string;
  roles: RoleId[];
  completada?: boolean;
}

export interface AlertItem {
  id: string;
  tipo: 'error' | 'warning' | 'info';
  titulo: string;
  descripcion: string;
  accionLabel: string;
  screen: ScreenId;
  entityId?: string;
  resuelta?: boolean;
}

export interface AuditEntry {
  id: string;
  fechaHora: string;
  usuario: string;
  rol: string;
  accion: string;
  entidad: string;
  detalle: string;
  valorAnterior?: string;
  valorNuevo?: string;
  ip: string;
}

export interface SystemConfig {
  alertaVencimientoDias: number;
  umbralAprobacionGoPct: number;
  fasesCategorias: { categoria: CategoriaMs; fase: 1 | 2 | 0; equivalenciaComercial: string }[];
  longitudMaxNombreMs: number;
}

export interface AppState {
  activeRoleId: RoleId;
  activeScreen: ScreenId;
  selectedFinanciadorId: string;
  selectedMsId: string;
  selectedRequestId: string;
  selectedBatchId: string;
  selectedNovedadId: string;
  matrixFilter?: {
    efectorId?: string;
    categoria?: CategoriaMs | 'Todas';
    soloPendientes?: boolean;
    tipo?: 'MS' | 'BC';
  };
  efectores: Efector[];
  financiadores: Financiador[];
  planes: Plan[];
  convenios: Convenio[];
  nomencladores: Nomenclador[];
  billingCodes: BillingCode[];
  medicalServices: MedicalService[];
  billingRules: BillingRule[];
  unmappedCodes: LocalUnmappedCode[];
  msRequests: MsRequest[];
  integrationBatches: IntegrationBatch[];
  novedades: Novedad[];
  massPriceBatches: MassPriceBatch[];
  tasks: InboxTask[];
  alerts: AlertItem[];
  auditLog: AuditEntry[];
  config: SystemConfig;
  lastSavedAt: string;
}
