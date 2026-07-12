import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MessageService } from 'primeng/api';
import { DatePicker } from 'primeng/datepicker';
import { ProgressSpinner } from 'primeng/progressspinner';
import { Select } from 'primeng/select';
import { Toast } from 'primeng/toast';
import { GoogleMap, MapMarker } from '@angular/google-maps';
import { AgendaApiService } from '../../../api/agenda-api.service';
import { AppConfigService } from '../../../core/config/app-config.service';
import { EmailApiService } from '../../../api/email-api.service';
import { AppointmentEmailBuilder } from '../../../api/appointment-email.builder';
import {
  AgregarClienteRequest,
  DoctorLegacy,
  EspecialidadLegacy,
  MascotaLegacy,
  RazaLegacy,
  SucursalLegacy,
  TipoMascotaLegacy,
} from '../../../core/models/api.models';
import { formatRut, isValidRut, normalizeRutForApi, stripRut } from '../../../shared/utils/rut.util';

interface TamanoMascota {
  iDTama: number;
  sNomRaza: string;
  cTama: string;
}

interface HoraDisponible {
  Hora: string;
  disp: boolean;
}

interface HoraRotatoria {
  Fecha: string;
  Hora: string;
}

interface ClienteAgenda {
  id: number;
  nombre: string;
  rut: string;
  mail: string;
  NombreMasc: string;
  IdMasc: number;
}

const NUEVA_MASCOTA = 'Agregar una nueva mascota';

/**
 * Página admin /CitaRotatoria. Paridad con CitaRotatoriaComponent legacy:
 * búsqueda de cliente por RUT, datos de mascota, y agendamiento rotatorio
 * o sobrecupo vía InsertarCitasVarias.
 */
@Component({
  selector: 'app-cita-rotatoria',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    Select,
    DatePicker,
    ProgressSpinner,
    Toast,
    GoogleMap,
    MapMarker,
  ],
  providers: [MessageService],
  templateUrl: './cita-rotatoria.component.html',
  styleUrl: './cita-rotatoria.component.scss',
})
export class CitaRotatoriaComponent implements OnInit {
  private readonly api = inject(AgendaApiService);
  private readonly config = inject(AppConfigService);
  private readonly emailApi = inject(EmailApiService);
  private readonly messages = inject(MessageService);

  readonly cargaCompleta = signal(false);
  readonly hoy = new Date();
  readonly mapCenter = signal<google.maps.LatLngLiteral | null>(null);
  readonly mapZoom = signal(12);

  // Flujo cliente / mascota
  crearCliente = false;
  mostrarAgenda = false;
  clienteEncontrado = false;
  rut = '';
  nombre = '';
  correo = '';
  numTel = '';
  direccion = '';
  fechaN: Date | null = new Date();
  sexo = 'Masculino';
  titular = false;
  rutValido = false;
  rutValidoText = '';
  nombreValidoText = '';
  telefonoValidoText = '';
  emailValidoText = '';
  direccionValidaText = '';
  fechaValidaText = '';
  private idDueno = 0;
  cliente: ClienteAgenda | null = null;

  tipos: TipoMascotaLegacy[] = [];
  razas: RazaLegacy[] = [];
  private todasLasRazas: RazaLegacy[] = [];
  readonly tamanos: TamanoMascota[] = [
    { iDTama: 1, sNomRaza: 'Pequeño', cTama: 'P' },
    { iDTama: 2, sNomRaza: 'Mediano', cTama: 'M' },
    { iDTama: 3, sNomRaza: 'Grande', cTama: 'L' },
    { iDTama: 4, sNomRaza: 'Extra Grande', cTama: 'X' },
  ];
  mascotas: MascotaLegacy[] = [];
  mascotaSelect: MascotaLegacy | null = null;
  mascotaEncontrada = false;
  nombreMascota = '';
  colorMasc = 'No Aplica';
  fechaNMascota: Date | null = null;
  tipoMas: TipoMascotaLegacy | null = null;
  razaMasc: RazaLegacy | null = null;
  tamaMasc: TamanoMascota = this.tamanos[0];

  // Flujo agenda
  rotatorioCita = true;
  especialidades: EspecialidadLegacy[] = [];
  sucursales: SucursalLegacy[] = [];
  medicos: DoctorLegacy[] = [];
  especialidad: EspecialidadLegacy | null = null;
  sucursal: SucursalLegacy | null = null;
  doctor: DoctorLegacy | null = null;
  imagenUrl = '';
  selecEspecialidad = false;
  selecSucursal = false;
  selecDoctor = false;
  calendarHorario: Date | null = null;
  worksDate: Date[] = [];
  fechaSelect = '';
  horaSelect = '';
  horaSelectDate: Date | null = null;
  horas: HoraDisponible[] = [];
  sinHoras = false;
  listaHoras: HoraRotatoria[] = [];
  descripcion = '';
  private horarios = '';
  private horasOcupadas = '';
  private tpoAtencion = 30;
  private diaMax = '';

  async ngOnInit(): Promise<void> {
    this.cargaCompleta.set(true);
    try {
      await this.config.load();
      const [tiposResp, razasResp, espResp] = await Promise.all([
        this.api.getDatosByAcc('T'),
        this.api.getDatosByAcc('R'),
        this.api.getDatosByAcc('E'),
      ]);
      if (tiposResp.status && tiposResp.dataTMa) {
        this.tipos = tiposResp.dataTMa;
        this.tipoMas = this.tipos[0] ?? null;
      }
      if (razasResp.status && razasResp.dataRaz) {
        this.todasLasRazas = razasResp.dataRaz;
        this.razas = razasResp.dataRaz;
        this.razaMasc = this.razas[0] ?? null;
      }
      if (espResp.status) {
        this.especialidades = (espResp['dataEsp'] as EspecialidadLegacy[]) ?? [];
      }
      this.mascotaSelect = {
        iIdMascota: 0,
        sNomMascota: NUEVA_MASCOTA,
        iIdRaza: 0,
        sColor: '',
        'sTamaño': '',
        dFechNac: null,
      };
    } catch {
      this.toast('error', 'Error', 'No se pudieron cargar los catálogos');
    } finally {
      this.cargaCompleta.set(false);
    }
  }

  formateaRutInput(): void {
    setTimeout(() => {
      if (this.rut.length > 2) {
        this.rut = formatRut(this.rut);
      }
    }, 50);
  }

  async compararCliente(): Promise<void> {
    if (stripRut(this.rut).length < 5) {
      this.rutValidoText = 'ingrese un rut valido';
      return;
    }
    this.cargaCompleta.set(true);
    try {
      const nrut = normalizeRutForApi(this.rut);
      const resp = await this.api.traerClientePorRut(nrut);
      if (resp.status === true) {
        this.crearCliente = false;
        this.clienteEncontrado = true;
        this.idDueno = Number(resp.idCli ?? 0);
        this.nombre = resp.nomCli ?? '';
        this.correo = resp.correo ?? '';
        this.fechaN = resp.fechNac ? new Date(String(resp.fechNac)) : new Date();
        this.numTel = resp.numTele ?? '';
        this.direccion = resp.direccion ?? '';
        this.titular = resp.btit !== true;
        this.sexo = resp.sexo === 'F' ? 'Femenino' : 'Masculino';
        this.rutValido = true;
        this.rutValidoText = '';
        this.rut = formatRut(this.rut);
        await this.cargarMascotasCliente(this.rut);
      } else {
        this.limpiarDatosCliente();
        this.mascotaEncontrada = false;
        this.clienteEncontrado = false;
        this.crearCliente = true;
        this.rutValido = isValidRut(nrut);
        this.rutValidoText = this.rutValido ? '' : ' EL Rut ingresado es invalido';
        if (this.rutValido) {
          this.rut = formatRut(this.rut);
        }
        this.vaciarMascota();
      }
    } catch {
      this.toast('error', 'Error', 'Error al consultar el cliente');
    } finally {
      this.cargaCompleta.set(false);
    }
  }

  private async cargarMascotasCliente(rutCli: string): Promise<void> {
    const resp = await this.api.getMascotasPorRut(rutCli.replace(/\./g, '').trim());
    if (resp.status && resp.data && resp.data.length > 0) {
      this.mascotaEncontrada = true;
      this.mascotas = [
        ...resp.data,
        {
          iIdMascota: 99,
          sNomMascota: NUEVA_MASCOTA,
          iIdRaza: 9999,
          sColor: '',
          'sTamaño': '',
          dFechNac: null,
        },
      ];
      this.mascotaSelect = this.mascotas[0];
      await this.llenarMascota();
    } else {
      this.mascotas = [];
      this.mascotaEncontrada = false;
      this.mascotaSelect = {
        iIdMascota: 0,
        sNomMascota: NUEVA_MASCOTA,
        iIdRaza: 0,
        sColor: '',
        'sTamaño': '',
        dFechNac: null,
      };
      this.vaciarMascota();
    }
  }

  async llenarMascota(): Promise<void> {
    const sel = this.mascotaSelect;
    if (!sel || sel.sNomMascota === NUEVA_MASCOTA) {
      this.vaciarMascota();
      return;
    }
    this.nombreMascota = sel.sNomMascota;
    this.colorMasc = sel.sColor || 'No Aplica';
    this.fechaNMascota = sel.dFechNac ? new Date(String(sel.dFechNac)) : null;
    this.tamaMasc = this.tamanos.find((t) => t.cTama === sel['sTamaño']) ?? this.tamanos[0];
    const raza = this.todasLasRazas.find((r) => r.iIdRaza === sel.iIdRaza);
    if (raza) {
      this.tipoMas = this.tipos.find((t) => t.iIdTipoMascota === raza.iIdTipoMascota) ?? this.tipoMas;
      const resp = await this.api.getRazasPorTipo(raza.iIdTipoMascota);
      if (resp.status && resp.data) {
        this.razas = resp.data;
      }
      this.razaMasc = this.razas.find((r) => r.iIdRaza === raza.iIdRaza) ?? raza;
    }
  }

  async getRazasXTipo(): Promise<void> {
    if (!this.tipoMas) return;
    const resp = await this.api.getRazasPorTipo(this.tipoMas.iIdTipoMascota);
    if (resp.status && resp.data) {
      this.razas = resp.data;
      this.razaMasc = this.razas[0] ?? null;
    }
  }

  usuarioAntiguo(): void {
    this.toast(
      'warn',
      'Cambio Bloqueado',
      'Los datos asociado a este rut se encuentran bloqueados por cuestiones de seguridad, se enviara un notificacion a nuestros encargados para realizar los cambios en su proxima visita'
    );
  }

  async agregarCliente(): Promise<void> {
    if (!(await this.validarDatosCliente())) return;
    this.cargaCompleta.set(true);
    try {
      await this.guardarClienteYMascota();
      this.armarClienteAgenda();
      this.mostrarAgenda = true;
    } catch {
      this.toast('error', 'Error', 'Error al guardar los datos');
    } finally {
      this.cargaCompleta.set(false);
    }
  }

  async reserva(): Promise<void> {
    if (!this.validarDatosMascota()) return;
    this.cargaCompleta.set(true);
    try {
      if (!this.mascotaSelect || this.mascotaSelect.sNomMascota === NUEVA_MASCOTA) {
        await this.crearMascota();
      } else {
        await this.actualizarMascota();
      }
      this.armarClienteAgenda();
      this.mostrarAgenda = true;
    } catch {
      this.toast('error', 'Error', 'Error al preparar la reserva');
    } finally {
      this.cargaCompleta.set(false);
    }
  }

  activarAtributos(tipo: 'E' | 'S' | 'D'): void {
    this.sinHoras = false;
    if (tipo === 'E') {
      this.selecEspecialidad = true;
      this.selecSucursal = false;
      this.selecDoctor = false;
      this.sucursales = [];
      this.medicos = [];
      this.sucursal = null;
      this.doctor = null;
      this.resetFechaHora();
      void this.traerSucursales();
    }
    if (tipo === 'S') {
      this.selecSucursal = true;
      this.selecDoctor = false;
      this.medicos = [];
      this.doctor = null;
      this.resetFechaHora();
      this.centrarMapa();
      void this.traerDoctores();
    }
    if (tipo === 'D') {
      this.selecDoctor = true;
      this.resetFechaHora();
      this.imagenUrl = this.doctor?.sNomIma ?? '';
      void this.obtenerDiasDeTrabajo();
    }
  }

  checkDateForWork(date: { year: number; month: number; day: number }): boolean {
    const cal = new Date(date.year, date.month, date.day);
    cal.setHours(0, 0, 0, 0);
    return this.worksDate.some((d) => d.getTime() === cal.getTime());
  }

  onSelectFecha(event: Date): void {
    this.horas = [];
    this.horaSelect = '';
    this.horaSelectDate = null;
    const fecha = this.toIsoDate(new Date(event));
    const hoy = this.toIsoDate(new Date());
    if (fecha < hoy) {
      this.toast('warn', 'Faltan datos por llenar', 'El dia elegido debe ser mayor a la fecha actual');
      return;
    }
    if (this.diaMax && fecha > this.diaMax) {
      this.toast('warn', 'Faltan datos por llenar', 'El dia elegido debe ser menor a las fechas adminitidas');
      return;
    }
    this.fechaSelect = fecha;
    this.calcularHorarios(fecha);
  }

  seleccionarHora(hora: HoraDisponible): void {
    if (!hora.disp || this.rotatorioCita) return;
    this.horaSelect = hora.Hora;
    const [h, m] = hora.Hora.split(':').map((n) => parseInt(n, 10));
    this.horaSelectDate = new Date();
    this.horaSelectDate.setHours(h, m, 0, 0);
  }

  pushHorarios(hora: string): void {
    if (!this.rotatorioCita || !this.fechaSelect) return;
    let canInsert = true;
    let actualizada = false;
    for (const item of this.listaHoras) {
      if (item.Fecha === this.fechaSelect && item.Hora === hora) {
        canInsert = false;
      }
      if (item.Fecha === this.fechaSelect && item.Hora !== hora) {
        canInsert = false;
        actualizada = true;
        item.Hora = hora;
      }
    }
    if (canInsert) {
      if (this.listaHoras.length < 10) {
        this.listaHoras.push({ Fecha: this.fechaSelect, Hora: hora });
        this.listaHoras.sort((a, b) => (a.Fecha > b.Fecha ? 1 : a.Fecha < b.Fecha ? -1 : 0));
      } else {
        this.toast('warn', 'Maximo de Horas', 'Solo se permiten agregar diez hora');
      }
    } else if (!actualizada) {
      this.toast('warn', 'Hora Previamente registrada', 'La hora que a seleccionado se encuentra ya registada ese mismo dia');
    } else {
      this.toast('info', 'Hora Actualizada registrada', 'La fecha que a seleccionado ya se encuentra ya registada, por lo que la hora ha sido actulizada');
    }
  }

  quitarHoraRotatoria(index: number): void {
    this.listaHoras.splice(index, 1);
  }

  onHoraSobrecupoChange(value: Date | null): void {
    this.horaSelectDate = value;
    if (!value) {
      this.horaSelect = '';
      return;
    }
    this.horaSelect = `${String(value.getHours()).padStart(2, '0')}:${String(value.getMinutes()).padStart(2, '0')}`;
  }

  async agregarCita(): Promise<void> {
    if (!this.validarSeleccionAgenda(true)) return;
    const payload = {
      tipAge: 'S',
      idCli: this.cliente!.id,
      idMas: this.cliente!.IdMasc,
      idSuc: this.sucursal!.idSuc,
      idDoc: this.doctor!.iddoc,
      idPre: 0,
      idEsp: this.especialidad!.iIdEsp,
      fecAges: `${this.fechaSelect}T${this.horaSelect}:00.279Z`,
    };
    this.toast('info', 'Cita Ingresada', 'La Cita se esta ingresando al sistema por favor espere');
    this.cargaCompleta.set(true);
    try {
      const resp = await this.api.insertarCitasVarias(payload);
      if (resp.status === true) {
        await this.enviarCorreoSobrecupo(String(resp['code'] ?? ''));
        this.toast('success', 'Cita Ingresada Correctamente', 'La Cita ingresa ha sido regristrada correctamente');
        this.resetAgenda();
      } else {
        this.toast('error', 'Cita No Ingresada', 'La Citas ingresada no ha sido registrada');
      }
    } catch {
      this.toast('error', 'Cita No Ingresada', 'La Citas ingresada no ha sido registrada');
    } finally {
      this.cargaCompleta.set(false);
    }
  }

  async agregarCitaRotatoria(): Promise<void> {
    if (!this.validarSeleccionAgenda(false)) return;
    if (this.listaHoras.length === 0) {
      this.toast('warn', 'Faltan datos por llenar', 'Debe Seleccionar una hora para cita');
      return;
    }
    let horasRotatorias = '';
    for (const item of this.listaHoras) {
      horasRotatorias += `${item.Fecha},${item.Hora},`;
    }
    horasRotatorias = horasRotatorias.slice(0, -1);
    const payload = {
      tipAge: 'R',
      idCli: this.cliente!.id,
      idMas: this.cliente!.IdMasc,
      idSuc: this.sucursal!.idSuc,
      idDoc: this.doctor!.iddoc,
      idPre: 0,
      idEsp: this.especialidad!.iIdEsp,
      fecAges: horasRotatorias,
    };
    this.toast('info', 'Citas Ingresadas', 'Las Citas se estan ingresando al sistema por favor espere');
    this.cargaCompleta.set(true);
    try {
      const resp = await this.api.insertarCitasVarias(payload);
      if (resp.status === true) {
        await this.enviarCorreoRotatorio(horasRotatorias);
        this.toast('success', 'Citas Ingresadas Correctamente', 'Las Citas ingresas han sidos regristradas correctamente');
        this.resetAgenda();
      } else {
        this.toast('error', 'Citas No Ingresadas', 'Las Citas ingresas no han sidos registradas');
      }
    } catch {
      this.toast('error', 'Citas No Ingresadas', 'Las Citas ingresas no han sidos registradas');
    } finally {
      this.cargaCompleta.set(false);
    }
  }

  private validarSeleccionAgenda(singleHour: boolean): boolean {
    if (!this.especialidad) {
      this.toast('warn', 'Faltan datos por llenar', 'Debe Seleccionar una especialidad');
      return false;
    }
    if (!this.sucursal) {
      this.toast('warn', 'Faltan datos por llenar', 'Debe Seleccionar una Sucursal');
      return false;
    }
    if (!this.doctor) {
      this.toast('warn', 'Faltan datos por llenar', 'Debe Seleccionar un Doctor');
      return false;
    }
    if (!this.fechaSelect) {
      this.toast('warn', 'Faltan datos por llenar', 'Debe Seleccionar un dia para cita');
      return false;
    }
    if (this.fechaSelect < this.toIsoDate(new Date())) {
      this.toast('warn', 'Faltan datos por llenar', 'El dia elegido debe ser mayor a la fecha actual');
      return false;
    }
    if (singleHour && !this.horaSelect) {
      this.toast('warn', 'Faltan datos por llenar', 'Debe Seleccionar una hora para cita');
      return false;
    }
    return true;
  }

  private async enviarCorreoSobrecupo(codigo: string): Promise<void> {
    const mail = this.cliente?.mail ?? '';
    if (!mail) return;
    const detalle = [
      `CLIENTE: ${this.cliente?.NombreMasc ?? ''}`,
      `Doctor: ${this.doctor?.nomDoc ?? ''}`,
      `SEDE: ${this.sucursal?.sNombre ?? ''}`,
      `Ubicada en: ${this.sucursal?.sDirec ?? ''}`,
      `Área de: ${this.especialidad?.sNomEsp ?? ''}`,
      `Fecha: ${this.fechaSelect} Hora: ${this.horaSelect}`,
      codigo ? `Cod Cancelación: ${codigo}` : '',
      this.descripcion ? `Nota al médico: ${this.descripcion}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    await this.emailApi.send(
      AppointmentEmailBuilder.buildSobrecupo(mail, this.cliente?.nombre ?? '', detalle, this.config.cancelacionUrl)
    );
  }

  private async enviarCorreoRotatorio(horasRotatorias: string): Promise<void> {
    const mail = this.cliente?.mail ?? '';
    if (!mail) return;
    const parts = horasRotatorias.split(',');
    let html = '<ul style="margin:0;padding-left:20px;">';
    for (let i = 0; i + 1 < parts.length; i += 2) {
      html += `<li style="margin:4px 0;color:#2D3E50;">${parts[i]} a las ${parts[i + 1]}h</li>`;
    }
    html += '</ul>';
    await this.emailApi.send(
      AppointmentEmailBuilder.buildRotatorio(mail, this.cliente?.nombre ?? '', html, this.config.cancelacionUrl)
    );
  }

  private resetAgenda(): void {
    this.selecEspecialidad = false;
    this.selecSucursal = false;
    this.selecDoctor = false;
    this.sucursales = [];
    this.medicos = [];
    this.worksDate = [];
    this.horas = [];
    this.listaHoras = [];
    this.sucursal = null;
    this.doctor = null;
    this.fechaSelect = '';
    this.horaSelect = '';
    this.horaSelectDate = null;
    this.especialidad = null;
    this.calendarHorario = null;
  }

  private resetFechaHora(): void {
    this.worksDate = [];
    this.horas = [];
    this.fechaSelect = '';
    this.horaSelect = '';
    this.horaSelectDate = null;
    this.calendarHorario = null;
  }

  private centrarMapa(): void {
    const lat = parseFloat(String(this.sucursal?.slati ?? ''));
    const lng = parseFloat(String(this.sucursal?.slong ?? ''));
    if (!isNaN(lat) && !isNaN(lng)) {
      this.mapCenter.set({ lat, lng });
      this.mapZoom.set(14);
    }
  }

  private async traerSucursales(): Promise<void> {
    if (!this.especialidad) return;
    this.cargaCompleta.set(true);
    try {
      const resp = await this.api.getDetalleCitasDocLegacy({
        acc: 'S',
        idEsp: this.especialidad.iIdEsp,
        idSuc: 0,
      });
      if (resp.status && resp.datS) {
        this.sucursales = resp.datS;
      }
    } finally {
      this.cargaCompleta.set(false);
    }
  }

  private async traerDoctores(): Promise<void> {
    if (!this.especialidad || !this.sucursal) return;
    this.cargaCompleta.set(true);
    try {
      const resp = await this.api.getDetalleCitasDocLegacy({
        acc: 'D',
        idEsp: this.especialidad.iIdEsp,
        idSuc: this.sucursal.idSuc,
      });
      if (resp.status && resp.datD) {
        const base = this.config.imageBase;
        this.medicos = resp.datD
          .map((d) => ({ ...d, sNomIma: `${base}${d.nomIma}.jpg` }))
          .sort(() => 0.5 - Math.random());
      }
    } finally {
      this.cargaCompleta.set(false);
    }
  }

  private async obtenerDiasDeTrabajo(): Promise<void> {
    if (!this.doctor || !this.especialidad || !this.sucursal) return;
    this.cargaCompleta.set(true);
    try {
      const resp = await this.api.getHorariosAgenda({
        idDoc: this.doctor.iddoc,
        idEsp: this.especialidad.iIdEsp,
        idSuc: this.sucursal.idSuc,
      });
      this.worksDate = [];
      this.diaMax = '';
      if (resp.status) {
        this.horarios = String(resp.sHorarios ?? '');
        this.horasOcupadas = String(resp.sHorOcu ?? '');
        this.tpoAtencion = parseInt(String(resp.iTpoAte ?? '30'), 10) || 30;
        for (const bloque of this.horarios.split(';')) {
          const fecha = bloque.split(',')[0];
          if (!fecha) continue;
          this.diaMax = fecha;
          const d = this.parseFecha(fecha);
          if (d) this.worksDate.push(d);
        }
      }
    } finally {
      this.cargaCompleta.set(false);
    }
  }

  private calcularHorarios(fecha: string): void {
    this.horas = [];
    this.sinHoras = false;
    const esHoy = fecha === this.toIsoDate(new Date());
    const ahora = new Date();
    const horaActual = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;
    for (const bloque of this.horarios.split(';')) {
      const partes = bloque.split(',');
      if (partes[0] !== fecha || partes.length < 5) continue;
      const inicio = parseInt(partes[1], 10) * 60 + parseInt(partes[2], 10);
      const fin = parseInt(partes[3], 10) * 60 + parseInt(partes[4], 10);
      for (let min = inicio; min < fin; min += this.tpoAtencion) {
        const hora = `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
        if (esHoy && hora < horaActual) continue;
        const ocupada = this.horasOcupadas.includes(`${fecha} ${hora}`);
        this.horas.push({ Hora: hora, disp: !ocupada });
      }
    }
    if (this.horas.length === 0) {
      this.sinHoras = true;
    }
  }

  private async guardarClienteYMascota(): Promise<void> {
    const rutadd = normalizeRutForApi(this.rut);
    const addCli: AgregarClienteRequest = {
      acc: 'N',
      idcli: 0,
      rutCli: rutadd,
      nom: this.nombre,
      fono: this.numTel,
      direc: this.direccion,
      mail: this.correo,
      nac: this.getFechas(this.fechaN ?? new Date()),
      idPrev: 0,
      tit: !this.titular,
      sex: this.sexo === 'Masculino' ? 'M' : 'F',
    };
    const existente = await this.api.traerClientePorRut(rutadd);
    if (!existente.status) {
      const resp = await this.api.agregarCliente(addCli);
      if (resp.status && resp.idCliente !== undefined) {
        this.idDueno = Number(resp.idCliente);
      }
    } else {
      this.idDueno = Number(existente.idCli ?? this.idDueno);
    }
    if (!this.mascotaSelect || this.mascotaSelect.sNomMascota === NUEVA_MASCOTA) {
      await this.crearMascota();
    } else {
      await this.actualizarMascota();
    }
  }

  private async crearMascota(): Promise<void> {
    const resp = await this.api.agregarMascota({
      acc: 'N',
      idMascota: 0,
      nomMascota: this.nombreMascota,
      idCli: this.idDueno,
      idRaza: this.razaMasc?.iIdRaza ?? 0,
      color: this.colorMasc,
      'tamaño': this.tamaMasc.cTama,
      fecNac: this.getFechas(this.fechaNMascota ?? new Date()),
    });
    const idMas = Number(resp.idMas ?? 0);
    if (this.mascotaSelect) {
      this.mascotaSelect.iIdMascota = idMas;
    }
  }

  private async actualizarMascota(): Promise<void> {
    const resp = await this.api.agregarMascota({
      acc: 'U',
      idMascota: this.mascotaSelect?.iIdMascota ?? 0,
      nomMascota: this.nombreMascota,
      idCli: this.idDueno,
      idRaza: this.razaMasc?.iIdRaza ?? 0,
      color: this.colorMasc,
      'tamaño': this.tamaMasc.cTama,
      fecNac: this.getFechas(this.fechaNMascota ?? new Date()),
    });
    const idMas = Number(resp.idMas ?? this.mascotaSelect?.iIdMascota ?? 0);
    if (this.mascotaSelect) {
      this.mascotaSelect.iIdMascota = idMas;
    }
  }

  private armarClienteAgenda(): void {
    this.cliente = {
      id: this.idDueno,
      nombre: this.nombre,
      rut: this.rut,
      mail: this.correo,
      NombreMasc: this.nombreMascota,
      IdMasc: this.mascotaSelect?.iIdMascota ?? 0,
    };
  }

  private async validarDatosCliente(): Promise<boolean> {
    this.limpiarErrores();
    let valido = true;
    if (this.rut === '' || !isValidRut(this.rut)) {
      this.rutValidoText = 'El Rut ingresado es invalido';
      valido = false;
    }
    if (this.nombre.length < 3) {
      this.nombreValidoText = 'El Nombre no puede tener menos de 3 letras';
      valido = false;
    }
    if (this.direccion.length < 3) {
      this.direccionValidaText = 'la direccion no puede ser corta';
      valido = false;
    }
    if (!this.fechaN) {
      this.fechaValidaText = 'La fecha no puede estar vacia';
      valido = false;
    } else if (this.getFechas(this.fechaN) > this.getFechas(new Date())) {
      this.fechaValidaText = 'La fecha no puede ser mayor al dia actual';
      valido = false;
    }
    this.validarTelefono();
    this.validarEmail();
    if (this.telefonoValidoText) valido = false;
    if (this.emailValidoText) valido = false;
    if (!this.validarDatosMascota()) return false;
    return valido;
  }

  private validarDatosMascota(): boolean {
    this.colorMasc = this.colorMasc || 'No Aplica';
    if (!this.nombreMascota || this.nombreMascota.length <= 1 || this.colorMasc.length < 3) {
      this.toast('warn', 'Datos Incompletos', 'Debe LLenar todos los datos de la mascota');
      return false;
    }
    if (!this.fechaNMascota || this.getFechas(this.fechaNMascota) > this.getFechas(new Date())) {
      this.toast('warn', 'Datos Incompletos', 'La fecha de nacimiento es incorrecta');
      return false;
    }
    return true;
  }

  private validarTelefono(): void {
    if (this.numTel !== '' && !this.numTel.startsWith('+')) {
      this.numTel = '+56' + this.numTel.replace(/^\+?56?/, '');
    }
    if (this.numTel === '') {
      this.telefonoValidoText = 'El telefono no puede estar vacio';
    } else if (!/^\+{1}([0-9]){11}$/.test(this.numTel)) {
      this.telefonoValidoText = 'El formato de telefono es invalido';
    } else {
      this.telefonoValidoText = '';
    }
  }

  private validarEmail(): void {
    if (this.correo === '') {
      this.emailValidoText = 'El email no puede estar vacio';
    } else if (!/^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/.test(this.correo)) {
      this.emailValidoText = 'Formato de correo invalido';
    } else {
      this.emailValidoText = '';
    }
  }

  private limpiarDatosCliente(): void {
    this.nombre = '';
    this.fechaN = new Date();
    this.direccion = '';
    this.numTel = '';
    this.correo = '';
  }

  private vaciarMascota(): void {
    this.nombreMascota = '';
    this.colorMasc = 'No Aplica';
    this.fechaNMascota = null;
  }

  private limpiarErrores(): void {
    this.rutValidoText = '';
    this.nombreValidoText = '';
    this.telefonoValidoText = '';
    this.emailValidoText = '';
    this.direccionValidaText = '';
    this.fechaValidaText = '';
  }

  private getFechas(date: Date): string {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${year}-${month}-${day}`;
  }

  private toIsoDate(d: Date): string {
    return this.getFechas(d);
  }

  private parseFecha(fecha: string): Date | null {
    const [y, m, day] = fecha.split('-').map((n) => parseInt(n, 10));
    if (!y || !m || !day) return null;
    const date = new Date(y, m - 1, day);
    date.setHours(0, 0, 0, 0);
    return date;
  }

  private toast(severity: 'success' | 'info' | 'warn' | 'error', summary: string, detail: string): void {
    this.messages.clear();
    this.messages.add({ key: 'tc', severity, summary, detail });
  }
}
