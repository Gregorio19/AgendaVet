import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MessageService } from 'primeng/api';
import { DatePicker } from 'primeng/datepicker';
import { ProgressSpinner } from 'primeng/progressspinner';
import { TableModule } from 'primeng/table';
import { Toast } from 'primeng/toast';
import { AgendaApiService } from '../../../api/agenda-api.service';
import { MapsService } from '../../../api/maps.service';
import { BranchMapComponent } from '../../../shared/components/branch-map.component';

interface SucursalLegacy {
  iIdSuc: number;
  sNombre: string;
  sDirec: string;
  iHini: number;
  iMini: number;
  iHfin: number;
  iMfin: number;
  slati?: string | number;
  slong?: string | number;
  [key: string]: unknown;
}

interface SucursalCol {
  header: string;
  nombre: string;
}

interface AdminSucursalPayload {
  acc: 'N' | 'U';
  idsuc: number;
  nomSuc: string;
  direc: string;
  hini: number;
  mini: number;
  hFin: number;
  mFin: number;
  lat: string;
  lon: string;
}

interface AdminSucursalResponse {
  message?: string;
  dataSuc?: SucursalLegacy[];
}

/**
 * Página admin /Sucursal. Paridad con SucursalComponent legacy:
 * CRUD con horarios, geocodificación y listado GetDatos acc 'S'.
 */
@Component({
  selector: 'app-sucursal',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    Toast,
    TableModule,
    ProgressSpinner,
    DatePicker,
    BranchMapComponent,
  ],
  providers: [MessageService],
  templateUrl: './sucursal.component.html',
  styleUrl: './sucursal.component.scss',
})
export class SucursalComponent implements OnInit {
  private readonly api = inject(AgendaApiService);
  private readonly maps = inject(MapsService);
  private readonly messageService = inject(MessageService);

  cargaCompleta = false;
  editar = false;
  id = 0;
  nombre = '';
  direccion = '';
  horIni: Date | null = null;
  horFin: Date | null = null;
  latitud = 0;
  longitud = 0;
  mapAddress = '';

  sucursales: SucursalLegacy[] = [];

  readonly cols: SucursalCol[] = [
    { header: 'Nombre', nombre: 'sNombre' },
    { header: 'Hora Inicio', nombre: 'iHini' },
    { header: 'Hora  Fin', nombre: 'iHfin' },
    { header: 'Direccion', nombre: 'sDirec' },
  ];

  ngOnInit(): void {
    this.limpiarFormulario();
    void this.traerSucursales();
  }

  async traerSucursales(): Promise<void> {
    this.cargaCompleta = true;
    const respuesta = await this.api.getDatosByAcc('S');
    this.sucursales = (respuesta.dataSuc as SucursalLegacy[] | undefined) ?? [];
    this.cargaCompleta = false;
  }

  sucursalSeleccionada(suc: SucursalLegacy): void {
    this.editar = true;
    this.id = suc.iIdSuc;
    this.nombre = suc.sNombre;
    this.direccion = suc.sDirec;
    this.mapAddress = suc.sDirec;
    this.horIni = this.parseHora(suc.iHini, suc.iMini);
    this.horFin = this.parseHora(suc.iHfin, suc.iMfin);
    this.latitud = parseFloat(String(suc.slati ?? 0)) || 0;
    this.longitud = parseFloat(String(suc.slong ?? 0)) || 0;
  }

  async onDireccionBlur(): Promise<void> {
    if (!this.direccion.trim()) return;
    this.mapAddress = this.direccion;
    await this.actualizarCoordenadas();
  }

  async ubicarEnMapa(): Promise<void> {
    if (!this.direccion.trim()) {
      this.toast('warn', 'Faltan datos por llenar', 'Debe ingresar una direccion para ubicar la sucursal en el mapa');
      return;
    }
    this.mapAddress = this.direccion;
    await this.actualizarCoordenadas();
  }

  async crearSucursal(): Promise<void> {
    await this.guardarSucursal('N');
  }

  async actualizarSucursal(): Promise<void> {
    await this.guardarSucursal('U');
  }

  cargarNuevamente(): void {
    this.limpiarFormulario();
  }

  formathora(hora: number, minutos: number): string {
    const h = parseInt(String(hora), 10);
    const m = parseInt(String(minutos), 10);
    return `${h < 10 ? '0' + h : h}:${m < 10 ? '0' + m : m}`;
  }

  private limpiarFormulario(): void {
    this.editar = false;
    this.id = 0;
    this.nombre = '';
    this.direccion = '';
    this.mapAddress = '';
    this.horIni = null;
    this.horFin = null;
    this.latitud = 0;
    this.longitud = 0;
  }

  private async guardarSucursal(acc: 'N' | 'U'): Promise<void> {
    const horaInicio = this.formatHora(this.horIni);
    const horaFinal = this.formatHora(this.horFin);

    if (!this.horIni) {
      this.toast('warn', 'Faltan datos por llenar', 'Debe indicar una hora de Apertura para la sucursal');
      return;
    }
    if (!this.horFin) {
      this.toast('warn', 'Faltan datos por llenar', 'Debe indicar una hora de Cierre para la sucursal');
      return;
    }
    if (!this.validarHorarios(horaInicio, horaFinal)) return;
    if (!this.nombre.trim()) {
      this.toast('warn', 'Faltan datos por llenar', 'El nombre no puede estar vacio');
      return;
    }
    if (!this.direccion.trim()) {
      this.toast('warn', 'Faltan datos por llenar', 'Debe ingresar una direccion para ubicar la sucursal en el mapa');
      return;
    }

    if (acc === 'N') {
      const duplicada = this.sucursales.some(
        (s) => s.sDirec === this.direccion && s.sNombre === this.nombre
      );
      if (duplicada) {
        this.toast(
          'warn',
          'Sucursal ya existente',
          'Ya existe un sucursal creada con el mismo nombre y direccion'
        );
        return;
      }
    }

    this.cargaCompleta = true;
    try {
      await this.actualizarCoordenadas();

      const payload: AdminSucursalPayload = {
        acc,
        idsuc: acc === 'U' ? this.id : 0,
        nomSuc: this.nombre.trim(),
        direc: this.direccion.trim(),
        hini: parseInt(horaInicio.split(':')[0], 10),
        mini: parseInt(horaInicio.split(':')[1], 10),
        hFin: parseInt(horaFinal.split(':')[0], 10),
        mFin: parseInt(horaFinal.split(':')[1], 10),
        lat: this.truncarCoord(this.latitud),
        lon: this.truncarCoord(this.longitud),
      };

      const respuesta = (await this.api.administracionSucursales(
        payload as unknown as Record<string, unknown>
      )) as AdminSucursalResponse;
      if (respuesta.message === 'OK') {
        this.sucursales = respuesta.dataSuc ?? this.sucursales;
        this.toast(
          'success',
          acc === 'N' ? 'Ingreso Correcto' : 'Actualizacion Correcta',
          acc === 'N'
            ? 'Los datos de la Sucursal se han Agregado correctamente'
            : 'Los datos de la Sucursal se han Actualizado correctamente'
        );
        this.limpiarFormulario();
        await this.traerSucursales();
      } else {
        this.toast(
          'error',
          acc === 'N' ? 'Error al Ingresar' : 'Error al Ingresar',
          `Ha ocurrido un error al ${acc === 'N' ? 'agregar' : 'actualizar'} los datos: ${respuesta.message ?? ''}`
        );
      }
    } finally {
      this.cargaCompleta = false;
    }
  }

  private validarHorarios(horaInicio: string, horaFinal: string): boolean {
    const [hi, mi] = horaInicio.split(':').map((v) => parseInt(v, 10));
    const [hf, mf] = horaFinal.split(':').map((v) => parseInt(v, 10));

    if (hf < hi || (hf === hi && mf < mi)) {
      this.toast(
        'warn',
        'Datos Incorrectos',
        'La Hora de cierre no puede ser menor a la hora de apertura'
      );
      return false;
    }
    if (hf === hi && mf === mi) {
      this.toast(
        'warn',
        'Datos Incorrectos',
        'La Hora de cierre no puede ser igual a la hora de apertura'
      );
      return false;
    }
    return true;
  }

  private async actualizarCoordenadas(): Promise<void> {
    const geo = await this.maps.geocodeAddress(this.direccion);
    const lat = geo.lat ?? geo.data?.lat;
    const lng = geo.lng ?? geo.data?.lng;
    if (lat != null && lng != null) {
      this.latitud = lat;
      this.longitud = lng;
    }
  }

  private parseHora(hora: number, minutos: number): Date {
    const d = new Date();
    d.setHours(parseInt(String(hora), 10), parseInt(String(minutos), 10), 0, 0);
    return d;
  }

  private formatHora(date: Date | null): string {
    if (!date) return '';
    const h = date.getHours();
    const m = date.getMinutes();
    return `${h < 10 ? '0' + h : h}:${m < 10 ? '0' + m : m}`;
  }

  private truncarCoord(value: number): string {
    const str = value.toString();
    return str.length > 11 ? str.substring(0, 10) : str;
  }

  private toast(severity: 'success' | 'info' | 'warn' | 'error', summary: string, detail: string): void {
    this.messageService.clear();
    this.messageService.add({ key: 'tc', severity, summary, detail });
  }
}
