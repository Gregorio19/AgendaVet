export interface ApiResponse<T = unknown> {
  status?: boolean;
  data?: T;
  message?: string;
  code?: number;
  codeStatus?: number;
  codAge?: string | number;
}

export interface LoginRequest {
  usu: string;
  pass: string;
}

export interface LoginResponse {
  status: boolean;
  idusu?: number;
  code?: number;
  message?: string;
}

/** Contrato legacy LoginDComponent → GetCredencialesDoc */
export interface LoginDoctorRequest {
  sRut: string;
  sPass: string;
}

export interface ClienteData {
  id?: number;
  rut?: string;
  nombre?: string;
  apellido?: string;
  mail?: string;
  telefono?: string;
  direccion?: string;
  [key: string]: unknown;
}

export interface MascotaData {
  id?: number;
  idCli?: number;
  nombre?: string;
  idRaza?: number;
  idTipo?: number;
  edad?: string;
  [key: string]: unknown;
}

export interface DatosCita {
  Nombremasc?: string;
  Doctor?: string;
  Sucursal?: string;
  Direccion?: string;
  Especialidad?: string;
  fecha?: string;
  hora?: string;
  codigoCita?: string | number;
  descripcion?: string;
  idSuc?: number;
  idDoc?: number;
  idEsp?: number;
  idCli?: number;
  idMas?: number;
  [key: string]: unknown;
}

export interface InsertarCitaRequest {
  idCli: number;
  idMas: number;
  idSuc: number;
  idDoc: number;
  idEsp: number;
  fecAge: string;
  datoCita?: string;
  tipAge?: string;
  [key: string]: unknown;
}

export interface GetDatosRequest {
  tipo: string;
  id?: number;
  [key: string]: unknown;
}

export interface ActCitaRequest {
  acc?: string;
  idcita?: number;
  estado?: number | string;
  camDatCli?: boolean;
  numBon?: number;
  rutCli?: string;
  codAge?: string | number;
  rut?: string;
  tipAge?: string;
  [key: string]: unknown;
}

export interface EmailSendRequest {
  to: string[];
  cc: string[];
  bcc: string[];
  subject: string;
  htmlContent: string;
  textContent: string;
  attachments: unknown[];
}

// ---- Contratos legacy (bundle FrontDespliegue) ----

/** Respuesta de GetDatos { acc: 'T' } */
export interface TipoMascotaLegacy {
  iIdTipoMascota: number;
  sNomTipo: string;
  [key: string]: unknown;
}

/** Respuesta de GetDatos { acc: 'R' } y GetRazas { idTipMas } */
export interface RazaLegacy {
  iIdRaza: number;
  iIdTipoMascota: number;
  sNomRaza: string;
  [key: string]: unknown;
}

export interface GetDatosLegacyResponse {
  status: boolean;
  dataTMa?: TipoMascotaLegacy[];
  dataRaz?: RazaLegacy[];
  dataCli?: unknown[];
  dataDoc?: unknown[];
  dataEsp?: unknown[];
  dataSuc?: unknown[];
  data?: unknown[];
  [key: string]: unknown;
}

/** Respuesta de GetCliente { rut } */
export interface ClienteLegacyResponse {
  status: boolean;
  idCli?: number;
  nomCli?: string;
  correo?: string;
  fechNac?: string;
  numTele?: string;
  direccion?: string;
  btit?: boolean;
  sexo?: string;
  sRutCli?: string;
  [key: string]: unknown;
}

/** Item de GetMascotas { tipo: 'R', rutCli } */
export interface MascotaLegacy {
  iIdMascota: number;
  sNomMascota: string;
  iIdRaza: number;
  sColor: string;
  'sTamaño': string;
  dFechNac: string | null;
  [key: string]: unknown;
}

export interface GetMascotasLegacyResponse {
  status: boolean;
  data?: MascotaLegacy[] | null;
  [key: string]: unknown;
}

/** Body de AdministracionClientes (legacy AgregarCliente) */
export interface AgregarClienteRequest {
  acc: 'N' | 'U';
  idcli?: number;
  idCli?: number;
  rutCli: string;
  nom: string;
  fono: string;
  direc: string;
  mail: string;
  nac: string;
  idPrev: number;
  tit: boolean;
  sex: string;
}

export interface AgregarClienteResponse {
  status: boolean;
  idCliente?: number;
  [key: string]: unknown;
}

/** Body de AdministracionMascotas (legacy AgregarMascota) */
export interface AgregarMascotaRequest {
  acc: 'N' | 'U';
  idMascota: number;
  nomMascota: string;
  idCli: number;
  idRaza: number;
  color: string;
  'tamaño': string;
  fecNac: string;
}

export interface AgregarMascotaResponse {
  status?: boolean;
  idMas?: number;
  [key: string]: unknown;
}

/** Item de GetDatos { acc: 'E' } */
export interface EspecialidadLegacy {
  iIdEsp: number;
  sNomEsp: string;
  [key: string]: unknown;
}

/** Item de GetDetalleCitasDoc { acc: 'S' } */
export interface SucursalLegacy {
  idSuc: number;
  sNombre: string;
  sDirec: string;
  slati?: string;
  slong?: string;
  [key: string]: unknown;
}

/** Item de GetDetalleCitasDoc { acc: 'D' } */
export interface DoctorLegacy {
  iddoc: number;
  nomDoc: string;
  nomIma?: string;
  infoDoc?: string;
  /** URL completa de la foto, se arma con Url_Imagen + nomIma + '.jpg' */
  sNomIma?: string;
  [key: string]: unknown;
}

export interface GetDetalleCitasDocResponse {
  status: boolean;
  datS?: SucursalLegacy[] | null;
  datD?: DoctorLegacy[] | null;
  [key: string]: unknown;
}

/** Respuesta de GetHorariosXFech { idDoc, idEsp, idSuc } (legacy GetHorariosAgenda) */
export interface HorariosAgendaResponse {
  status: boolean;
  iAgeDias?: number;
  /** Minutos por atención */
  iTpoAte?: number | string;
  /** Bloques "yyyy-MM-dd,HH,mm,HH,mm;..." */
  sHorarios?: string;
  /** Horas ocupadas "yyyy-MM-dd HH:mm,..." */
  sHorOcu?: string;
  [key: string]: unknown;
}

/** Body de InsertarCitas con contrato legacy (AgregarCita) */
export interface InsertarCitaLegacyRequest {
  idCli: number;
  idMas: number;
  idSuc: number;
  idDoc: number;
  idPre: number;
  idEsp: number;
  /** `yyyy-MM-ddTHH:mm:00.279Z` */
  fecAge: string;
  datoCita: string;
  camCli?: boolean;
}

export interface InsertarCitaLegacyResponse {
  status: boolean;
  codAge?: string | number;
  message?: string;
  [key: string]: unknown;
}

/** Objeto Cliente persistido en localStorage, compatible con el legacy (Addcli2) */
export interface ClienteSesionLegacy {
  acc?: string;
  idcli?: number;
  rutCli: string;
  nom: string;
  fono: string;
  direc: string;
  mail: string;
  nac?: string;
  idPrev?: number;
  tit?: boolean;
  sex?: string;
  camCli?: boolean;
  NombreMasc: string;
  IdMasc: number;
  [key: string]: unknown;
}
