import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { ProgressSpinner } from 'primeng/progressspinner';
import { Select } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { Toast } from 'primeng/toast';
import { AgendaApiService } from '../../../api/agenda-api.service';

interface TipoMascotaLegacy {
  iIdTipoMascota: number;
  sNomTipo: string;
  [key: string]: unknown;
}

interface RazaLegacy {
  iIdRaza: number;
  iIdTipoMascota: number;
  sNomRaza: string;
  [key: string]: unknown;
}

/** Respuesta legacy de AdministracionRazas. */
interface AdminRazaResponse {
  message?: string;
  dataRaz?: RazaLegacy[];
}

@Component({
  selector: 'app-raza',
  standalone: true,
  imports: [FormsModule, Select, TableModule, Toast, ProgressSpinner],
  providers: [MessageService],
  templateUrl: './raza.component.html',
  styleUrl: './raza.component.scss',
})
export class RazaComponent implements OnInit {
  private readonly api = inject(AgendaApiService);
  private readonly messageService = inject(MessageService);

  cargaCompleta = false;
  editar = false;
  id = 0;
  nombre = '';
  tipoMascota: TipoMascotaLegacy | null = null;
  tiposMascota: TipoMascotaLegacy[] = [];
  razas: RazaLegacy[] = [];

  readonly cols = [{ header: 'Nombre', nombre: 'sNomRaza' }];

  ngOnInit(): void {
    void this.cargarDatos();
  }

  private async cargarDatos(): Promise<void> {
    this.cargaCompleta = true;
    await Promise.all([this.traerRazas(), this.getTiposMascotas()]);
    this.cargaCompleta = false;
  }

  async traerRazas(): Promise<void> {
    const respuesta = await this.api.getDatosByAcc('R');
    this.razas = (respuesta.dataRaz as RazaLegacy[] | undefined) ?? [];
  }

  async getTiposMascotas(): Promise<void> {
    const respuesta = await this.api.getDatosByAcc('T');
    if (respuesta.status) {
      this.tiposMascota =
        (respuesta.dataTMa as TipoMascotaLegacy[] | undefined) ?? [];
      this.tipoMascota ??= this.tiposMascota[0] ?? null;
    }
  }

  razaSeleccionada(raza: RazaLegacy): void {
    this.editar = true;
    this.id = raza.iIdRaza;
    this.nombre = raza.sNomRaza;
    this.tipoMascota =
      this.tiposMascota.find(
        (tipo) => tipo.iIdTipoMascota === raza.iIdTipoMascota
      ) ?? null;
  }

  async agregarRaza(): Promise<void> {
    if (!this.validar('crear')) return;

    this.cargaCompleta = true;
    const respuesta = (await this.api.administracionRazas({
      acc: 'N',
      idRaza: 0,
      nomRaza: this.nombre,
      idTMas: this.tipoMascota!.iIdTipoMascota,
    })) as AdminRazaResponse;

    if (respuesta.message === 'OK') {
      this.razas = respuesta.dataRaz ?? this.razas;
      this.toast(
        'success',
        'Ingreso Correcto',
        'Los datos de la Raza se han Agregado correctamente'
      );
    } else {
      this.toast(
        'error',
        'Error al Ingresar',
        `Ha ocurrido un error al agregar los datos: ${String(respuesta.message ?? '')}`
      );
    }

    await this.traerRazas();
    this.cargaCompleta = false;
  }

  async actualizarRaza(): Promise<void> {
    if (!this.validar('actualizar')) return;

    this.cargaCompleta = true;
    const respuesta = (await this.api.administracionRazas({
      acc: 'U',
      idRaza: this.id,
      nomRaza: this.nombre,
      idTMas: this.tipoMascota!.iIdTipoMascota,
    })) as AdminRazaResponse;

    if (respuesta.message === 'OK') {
      this.razas = respuesta.dataRaz ?? this.razas;
      this.toast(
        'success',
        'Actualizacion Correcta',
        'Los datos de la Especialidad se han actualizado correctamente'
      );
    } else {
      this.toast(
        'error',
        'Error al Ingresar',
        `Ha ocurrido un error al actualizar los datos: ${String(respuesta.message ?? '')}`
      );
    }

    await this.traerRazas();
    this.cargaCompleta = false;
  }

  private validar(accion: 'crear' | 'actualizar'): boolean {
    if (this.nombre.length < 3) {
      this.toast(
        'warn',
        'Nombre invalido',
        accion === 'crear'
          ? 'El nombre de raza debe ser mayor a 3 caracteres'
          : 'El nombre de la Raza no puede tener menos de 3 caracteres'
      );
      return false;
    }

    if (!this.tipoMascota) {
      this.toast(
        'warn',
        'Nombre invalido',
        'Debe seleccionar un tipo de mascota'
      );
      return false;
    }

    return true;
  }

  private toast(
    severity: 'success' | 'error' | 'warn',
    summary: string,
    detail: string
  ): void {
    this.messageService.clear();
    this.messageService.add({ key: 'tc', severity, summary, detail });
  }
}
