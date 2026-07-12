import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AppConfigService } from '../core/config/app-config.service';
import {
  ActCitaRequest,
  AgregarClienteRequest,
  AgregarClienteResponse,
  AgregarMascotaRequest,
  AgregarMascotaResponse,
  ApiResponse,
  ClienteLegacyResponse,
  GetDatosLegacyResponse,
  GetDatosRequest,
  GetDetalleCitasDocResponse,
  GetMascotasLegacyResponse,
  HorariosAgendaResponse,
  InsertarCitaLegacyRequest,
  InsertarCitaLegacyResponse,
  InsertarCitaRequest,
  LoginRequest,
  LoginDoctorRequest,
  LoginResponse,
  RazaLegacy,
} from '../core/models/api.models';

@Injectable({ providedIn: 'root' })
export class AgendaApiService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(AppConfigService);

  private headers = new HttpHeaders({
    'Content-Type': 'application/json',
    Accept: 'application/json',
  });

  private async base(): Promise<string> {
    await this.config.load();
    return this.config.apiBase;
  }

  private post<T>(path: string, body: unknown): Promise<T> {
    return this.base().then((api) =>
      firstValueFrom(this.http.post<T>(`${api}${path}`, body, { headers: this.headers }))
    );
  }

  private get<T>(path: string): Promise<T> {
    return this.base().then((api) =>
      firstValueFrom(this.http.get<T>(`${api}${path}`, { headers: this.headers }))
    );
  }

  // Auth
  login(req: LoginRequest) {
    return this.post<LoginResponse>('/Listar/login', req).catch(
      () =>
        ({
          status: false,
          idusu: 0,
        }) as LoginResponse
    );
  }

  loginDoctor(req: LoginDoctorRequest | Record<string, unknown>) {
    return this.post<ApiResponse>('/Listar/GetCredencialesDoc', req);
  }

  // Clientes
  administracionClientes(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/Listar/AdministracionClientes', req);
  }

  getCliente(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/Listar/GetCliente', req);
  }

  getDatosCliente(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/Listar/GetDatosCliente', req);
  }

  actualizarCliente(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/Listar/ActualizarCliente', req);
  }

  administracionMascotas(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/Listar/AdministracionMascotas', req);
  }

  getMascotas(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/Listar/GetMascotas', req);
  }

  getRazas(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/Listar/GetRazas', req);
  }

  // ---- Contratos legacy (paridad con MediwebServiceService del bundle) ----

  /** GetDatos con el contrato legacy { acc: 'T' | 'R' | 'E' | 'C' | ... } */
  getDatosByAcc(acc: string) {
    return this.post<GetDatosLegacyResponse>('/Listar/GetDatos', { acc });
  }

  /** GetRazas por tipo de mascota (legacy GetDataRazaxtipo) */
  getRazasPorTipo(idTipMas: number) {
    return this.post<{ status: boolean; data?: RazaLegacy[] }>('/Listar/GetRazas', { idTipMas });
  }

  /** GetCliente por RUT (legacy TraerClienteRut) */
  traerClientePorRut(rut: string) {
    return this.post<ClienteLegacyResponse>('/Listar/GetCliente', { rut });
  }

  /** GetMascotas de un cliente por RUT (legacy GetDataMacotaCliente) */
  getMascotasPorRut(rutCli: string) {
    return this.post<GetMascotasLegacyResponse>('/Listar/GetMascotas', {
      tipo: 'R',
      idCli: 0,
      rutCli,
    });
  }

  /** AdministracionClientes con contrato legacy (AgregarCliente) */
  agregarCliente(req: AgregarClienteRequest) {
    return this.post<AgregarClienteResponse>('/Listar/AdministracionClientes', req);
  }

  /** AdministracionMascotas con contrato legacy (AgregarMascota) */
  agregarMascota(req: AgregarMascotaRequest) {
    return this.post<AgregarMascotaResponse>('/Listar/AdministracionMascotas', req);
  }

  /** GetDetalleCitasDoc (legacy ConsDetCitDoc): sucursales acc 'S' o doctores acc 'D' */
  getDetalleCitasDocLegacy(req: { acc: 'S' | 'D'; idEsp: number; idSuc: number }) {
    return this.post<GetDetalleCitasDocResponse>('/Listar/GetDetalleCitasDoc', req);
  }

  /** GetHorariosXFech (legacy GetHorariosAgenda): días y bloques de un doctor */
  getHorariosAgenda(req: { idDoc: number; idEsp: number; idSuc: number }) {
    return this.post<HorariosAgendaResponse>('/Listar/GetHorariosXFech', req);
  }

  /** InsertarCitas con contrato legacy (AgregarCita) */
  agregarCita(req: InsertarCitaLegacyRequest) {
    return this.post<InsertarCitaLegacyResponse>('/Listar/InsertarCitas', req);
  }

  // Maestros
  getDatos(req: GetDatosRequest) {
    return this.post<ApiResponse>('/Listar/GetDatos', req);
  }

  administracionSucursales(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/Listar/AdministracionSucursales', req);
  }

  administracionEspecialidades(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/Listar/AdministracionEspecialidades', req);
  }

  administracionDoctores(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/Listar/AdministracionDoctores', req);
  }

  administracionRazas(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/Listar/AdministracionRazas', req);
  }

  administracionTipoMascotas(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/Listar/AdministracionTipoMascotas', req);
  }

  obtenerEspecialidades() {
    return this.get<ApiResponse>('/Listar/ObtenerEspecialidades');
  }

  guardarImagen(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/Listar/GuardarImagen', req);
  }

  obtenerLatLng(address: string) {
    return this.post<ApiResponse>('/Listar/ObtenerLatLng', `"${address}"`);
  }

  // Horarios
  getHorarios(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/Listar/GetHorarios', req);
  }

  getHorariosXFech(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/Listar/GetHorariosXFech', req);
  }

  insertarHorasMedicos(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/Listar/InsertarHorasMedicos', req);
  }

  insertarHorasMedicosXFechas(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/Listar/InsertarHorasMedicosXFechas', req);
  }

  actualizarHoras(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/Listar/ActualizarHoras', req);
  }

  getHorasMedicas(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/Listar/GetHorasMedicas', req);
  }

  // Citas
  insertarCita(req: InsertarCitaRequest) {
    return this.post<ApiResponse>('/Listar/InsertarCitas', req);
  }

  insertarCitasVarias(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/Listar/InsertarCitasVarias', req);
  }

  getCitas(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/Listar/GetCitas', req);
  }

  /** updateCitas con contrato legacy ActCita (cancelación pública acc 'A') */
  cancelarCitaLegacy(req: {
    acc: 'A';
    idcita: 0;
    estado: 0;
    camDatCli: true;
    numBon: 0;
    rutCli: string;
    codAge: string | number;
  }) {
    return this.post<ApiResponse>('/Listar/updateCitas', req);
  }

  updateCitas(req: ActCitaRequest) {
    return this.post<ApiResponse>('/Listar/updateCitas', req);
  }

  actuNBonoCita(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/Listar/ActuNBonoCita', req);
  }

  obtenerCitasMedicas(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/Listar/ObtenerCitasMedicas', req);
  }

  obtenerDocXSucursalXEspecialidades(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/Listar/ObtenerDocXSucursalXEspecialidades', req);
  }

  getDetalleCitasDoc(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/Listar/GetDetalleCitasDoc', req);
  }
}
