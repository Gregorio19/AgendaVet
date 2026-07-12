import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Select } from 'primeng/select';
import { DatePicker } from 'primeng/datepicker';
import { ProgressSpinner } from 'primeng/progressspinner';
import { GoogleMap, MapMarker } from '@angular/google-maps';
import { AgendaApiService } from '../../../api/agenda-api.service';
import { AppConfigService } from '../../../core/config/app-config.service';
import { SessionStore } from '../../../core/stores/session.store';
import { AppointmentStore } from '../../../core/stores/appointment.store';
import { ToastService } from '../../../shared/services/toast.service';
import { TimeoutComponent } from '../../../shared/components/timeout.component';
import { formatRut } from '../../../shared/utils/rut.util';
import {
  DoctorLegacy,
  EspecialidadLegacy,
  SucursalLegacy,
} from '../../../core/models/api.models';

interface HoraDisponible {
  Hora: string;
  disp: boolean;
}

/**
 * Página pública /Agendar. Paridad con el DatosAgendaComponent legacy:
 * cascada Especialidad → Sucursal (con mapa) → Médico (con foto) → calendario
 * con días de trabajo destacados → grilla de horas libre/ocupada → InsertarCitas.
 */
@Component({
  selector: 'app-datos-agenda',
  standalone: true,
  imports: [FormsModule, Select, DatePicker, ProgressSpinner, GoogleMap, MapMarker, TimeoutComponent],
  templateUrl: './datos-agenda.component.html',
  styleUrl: './datos-agenda.component.scss',
})
export class DatosAgendaComponent implements OnInit {
  private readonly api = inject(AgendaApiService);
  private readonly config = inject(AppConfigService);
  private readonly session = inject(SessionStore);
  private readonly appointmentStore = inject(AppointmentStore);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly cargaCompleta = signal(false);
  readonly mapCenter = signal<google.maps.LatLngLiteral | null>(null);
  readonly mapZoom = signal(12);

  cliente: Record<string, unknown> | null = null;
  rutFormateado = '';
  private idCli = 0;

  // Catálogos y selección (nombres alineados al legacy)
  especialidades: EspecialidadLegacy[] = [];
  sucursales: SucursalLegacy[] = [];
  medicos: DoctorLegacy[] = [];
  especialidad: EspecialidadLegacy | null = null;
  sucursal: SucursalLegacy | null = null;
  doctor: DoctorLegacy | null = null;
  imagenUrl = '';

  // Visibilidad progresiva (legacy Selec*)
  selecEspecialidad = false;
  selecSucursal = false;
  selecDoctor = false;
  mostrarDetalle = false;

  // Calendario y horas
  calendarHorario: Date | null = null;
  worksDate: Date[] = [];
  fechaSelect = '';
  horaSelect = '';
  horas: HoraDisponible[] = [];
  sinHoras = false;
  descripcion = '';

  // Datos de horario del doctor (legacy horCon/horOcu/horAte/diamax)
  private horarios = '';
  private horasOcupadas = '';
  private tpoAtencion = 30;
  private diaMax = '';

  async ngOnInit(): Promise<void> {
    this.session.setSession({ tipou: 3 });
    this.cliente = (this.session.cliente() as Record<string, unknown> | null) ?? null;
    if (!this.cliente) {
      this.toast.warn('Faltan datos', 'Debe registrar sus datos antes de agendar');
      await this.router.navigate(['/Cliente-Agenda']);
      return;
    }
    this.rutFormateado = formatRut(String(this.cliente['rutCli'] ?? ''));

    this.cargaCompleta.set(true);
    try {
      await this.config.load();
      const [espResp, cliResp] = await Promise.all([
        this.api.getDatosByAcc('E'),
        this.api.traerClientePorRut(String(this.cliente['rutCli'] ?? '')),
      ]);
      if (espResp.status) {
        this.especialidades = (espResp['dataEsp'] as EspecialidadLegacy[]) ?? [];
      }
      if (cliResp.status) {
        this.idCli = Number(cliResp.idCli ?? 0);
      }
    } catch {
      this.toast.error('Error al cargar los datos de la agenda');
    } finally {
      this.cargaCompleta.set(false);
    }
  }

  /** Legacy ActivarAtributos(): cascada de selección E → S → D. */
  activarAtributos(tipo: 'E' | 'S' | 'D'): void {
    this.mostrarDetalle = false;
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
      this.mostrarDetalle = true;
      void this.obtenerDiasDeTrabajo();
    }
  }

  private resetFechaHora(): void {
    this.worksDate = [];
    this.horas = [];
    this.fechaSelect = '';
    this.horaSelect = '';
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

  /** Legacy traerSucursales(): GetDetalleCitasDoc acc 'S'. */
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
    } catch {
      this.toast.error('Error al cargar sucursales');
    } finally {
      this.cargaCompleta.set(false);
    }
  }

  /** Legacy traerDoctores(): GetDetalleCitasDoc acc 'D' + foto + orden aleatorio. */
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
        const doctores = resp.datD.map((d) => ({
          ...d,
          sNomIma: `${base}${d.nomIma}.jpg`,
        }));
        // El legacy muestra los médicos en orden aleatorio
        this.medicos = doctores.sort(() => 0.5 - Math.random());
      }
    } catch {
      this.toast.error('Error al cargar médicos');
    } finally {
      this.cargaCompleta.set(false);
    }
  }

  /** Legacy obtenerDiasDetrabajo(): GetHorariosXFech y días laborales del calendario. */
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
    } catch {
      this.toast.error('Error al cargar horarios del médico');
    } finally {
      this.cargaCompleta.set(false);
    }
  }

  /** Marca en el calendario los días con horario del doctor. */
  checkDateForWork(date: { year: number; month: number; day: number }): boolean {
    const cal = new Date(date.year, date.month, date.day);
    cal.setHours(0, 0, 0, 0);
    return this.worksDate.some((d) => d.getTime() === cal.getTime());
  }

  /** Legacy onSelect(): valida la fecha elegida y calcula las horas. */
  onSelectFecha(event: Date): void {
    this.horas = [];
    this.horaSelect = '';
    const fecha = this.toIsoDate(new Date(event));
    const hoy = this.toIsoDate(new Date());
    if (fecha < hoy) {
      this.toast.warn('Faltan datos por llenar', 'El dia elegido debe ser mayor a la fecha actual');
      return;
    }
    if (this.diaMax && fecha > this.diaMax) {
      this.toast.warn('Faltan datos por llenar', 'El dia elegido debe ser menor a las fechas adminitidas');
      return;
    }
    this.fechaSelect = fecha;
    this.calcularHorarios(fecha);
  }

  /** Legacy calcularHorarios(): genera bloques de tpoAtencion minutos y marca ocupados. */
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
      // El legacy incluye todo bloque que inicia antes de la hora de término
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

  seleccionarHora(hora: HoraDisponible): void {
    if (hora.disp) {
      this.horaSelect = hora.Hora;
    }
  }

  /** Legacy AgregarCita(): valida selección, InsertarCitas y navega a /Resumen. */
  async agregarCita(): Promise<void> {
    if (!this.especialidad) {
      this.toast.warn('Faltan datos por llenar', 'Debe Seleccionar una especialidad');
      return;
    }
    if (!this.sucursal) {
      this.toast.warn('Faltan datos por llenar', 'Debe Seleccionar una Sucursal');
      return;
    }
    if (!this.doctor) {
      this.toast.warn('Faltan datos por llenar', 'Debe Seleccionar un Doctor');
      return;
    }
    if (!this.fechaSelect) {
      this.toast.warn('Faltan datos por llenar', 'Debe Seleccionar un dia para cita');
      return;
    }
    if (this.fechaSelect < this.toIsoDate(new Date())) {
      this.toast.warn('Faltan datos por llenar', 'El dia elegido debe ser mayor a la fecha actual');
      return;
    }
    if (!this.horaSelect) {
      this.toast.warn('Faltan datos por llenar', 'Debe Seleccionar una hora para cita');
      return;
    }

    this.cargaCompleta.set(true);
    try {
      const resp = await this.api.agregarCita({
        idCli: this.idCli,
        idMas: Number(this.cliente?.['IdMasc'] ?? this.cliente?.['idMas'] ?? 0),
        idSuc: this.sucursal.idSuc,
        idDoc: this.doctor.iddoc,
        idPre: 0,
        idEsp: this.especialidad.iIdEsp,
        fecAge: `${this.fechaSelect}T${this.horaSelect}:00.279Z`,
        datoCita: this.descripcion ?? '',
        camCli: Boolean(this.cliente?.['camCli']),
      });
      if (!resp.status) {
        this.toast.warn('No se pudo Agendar', String(resp.message ?? ''));
        return;
      }
      // Objeto DatosCita compatible con legacy + /Resumen
      this.appointmentStore.setCita({
        Sucursal: this.sucursal.sNombre,
        Direccion: this.sucursal.sDirec,
        Doctor: this.doctor.nomDoc,
        Especialidad: this.especialidad.sNomEsp,
        fecha: this.fechaSelect,
        hora: this.horaSelect,
        descripcion: this.descripcion ?? '',
        idMas: Number(this.cliente?.['IdMasc'] ?? 0),
        Nombremasc: String(this.cliente?.['NombreMasc'] ?? ''),
        codigoCita: String(resp.codAge ?? ''),
        idSuc: this.sucursal.idSuc,
        idDoc: this.doctor.iddoc,
        idEsp: this.especialidad.iIdEsp,
        idCli: this.idCli,
      });
      await this.router.navigate(['/Resumen']);
    } catch {
      this.toast.error('No se pudo agendar la cita');
    } finally {
      this.cargaCompleta.set(false);
    }
  }

  private toIsoDate(d: Date): string {
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const dia = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mes}-${dia}`;
  }

  private parseFecha(fecha: string): Date | null {
    const [y, m, d] = fecha.split('-').map((n) => parseInt(n, 10));
    if (!y || !m || !d) return null;
    const date = new Date(y, m - 1, d);
    date.setHours(0, 0, 0, 0);
    return date;
  }
}
