import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { ProgressSpinner } from 'primeng/progressspinner';
import { TableModule } from 'primeng/table';
import { Toast } from 'primeng/toast';
import { AgendaApiService } from '../../../api/agenda-api.service';

interface TipoMascotaLegacy {
  iIdTipoMascota: number;
  sNomTipo: string;
  [key: string]: unknown;
}

interface TipoMascotaCol {
  header: string;
  nombre: string;
}

interface AdminTipoMascotaPayload {
  acc: 'N' | 'U';
  idTMas: number;
  nomTipo: string;
  [key: string]: unknown;
}

/** Respuesta legacy de AdministracionTipoMascotas. */
interface AdminTipoMascotaResponse {
  message?: string;
  data?: TipoMascotaLegacy[];
  dataTMa?: TipoMascotaLegacy[];
}

/**
 * Página admin /TipoMascota. Paridad con TipoMascotaComponent legacy:
 * CRUD vía AdministracionTipoMascotas y listado GetDatos acc 'T'.
 */
@Component({
  selector: 'app-tipo-mascota',
  standalone: true,
  imports: [FormsModule, Toast, TableModule, ProgressSpinner],
  providers: [MessageService],
  templateUrl: './tipo-mascota.component.html',
  styleUrl: './tipo-mascota.component.scss',
})
export class TipoMascotaComponent implements OnInit {
  private readonly api = inject(AgendaApiService);
  private readonly messageService = inject(MessageService);

  cargaCompleta = false;
  editar = false;
  id = 0;
  nombre = '';
  tiposMascota: TipoMascotaLegacy[] = [];

  readonly cols: TipoMascotaCol[] = [{ header: 'Tipo de Mascota', nombre: 'sNomTipo' }];

  ngOnInit(): void {
    this.cargaCompleta = false;
    this.editar = false;
    this.nombre = '';
    void this.getTiposMascotas();
  }

  /** Legacy GetTiposMascotas(). */
  async getTiposMascotas(): Promise<void> {
    this.cargaCompleta = true;
    const respuesta = await this.api.getDatosByAcc('T');
    if (respuesta.status) {
      this.tiposMascota =
        (respuesta.dataTMa as TipoMascotaLegacy[] | undefined) ?? [];
    }
    this.cargaCompleta = false;
  }

  /** Legacy Especialidad_seleccionado(). */
  tipoMascotaSeleccionado(tipo: TipoMascotaLegacy): void {
    this.editar = true;
    this.id = tipo.iIdTipoMascota;
    this.nombre = tipo.sNomTipo;
  }

  /** Legacy AgregarEspecialidad(). */
  async agregarTipoMascota(): Promise<void> {
    this.cargaCompleta = true;

    if (this.nombre.length < 3) {
      this.toastWarn(
        'Nombre invalido',
        'El nombre de la sucursal no puede tener menos de 3 caracteres'
      );
    } else {
      const payload: AdminTipoMascotaPayload = {
        acc: 'N',
        idTMas: 0,
        nomTipo: this.nombre,
      };

      const respuesta = (await this.api.administracionTipoMascotas(
        payload
      )) as AdminTipoMascotaResponse;

      if (respuesta.message === 'OK') {
        this.tiposMascota =
          respuesta.data ?? respuesta.dataTMa ?? this.tiposMascota;
        this.toastSuccess(
          'Ingreso Correcto',
          'Los datos de la Especialidad se han Agregado correctamente'
        );
      } else {
        this.toastError(
          'Error al Ingresar',
          `Ha ocurrido un error al agregar los datos: ${String(respuesta.message ?? '')}`
        );
      }

      await this.getTiposMascotas();
    }

    this.cargaCompleta = false;
  }

  /** Legacy ActualizarEspecialidad(). */
  async actualizarTipoMascota(): Promise<void> {
    this.cargaCompleta = true;

    if (this.nombre.length < 3) {
      this.toastWarn(
        'Nombre invalido',
        'El nombre de la sucursal no puede tener menos de 3 caracteres'
      );
    } else {
      const payload: AdminTipoMascotaPayload = {
        acc: 'U',
        idTMas: this.id,
        nomTipo: this.nombre,
      };

      const respuesta = (await this.api.administracionTipoMascotas(
        payload
      )) as AdminTipoMascotaResponse;

      if (respuesta.message === 'OK') {
        this.tiposMascota =
          respuesta.data ?? respuesta.dataTMa ?? this.tiposMascota;
        this.toastSuccess(
          'Actualizacion Correcta',
          'Los datos de la Especialidad se han actualizado correctamente'
        );
      } else {
        this.toastError(
          'Error al Ingresar',
          `Ha ocurrido un error al actualizar los datos: ${String(respuesta.message ?? '')}`
        );
      }

      await this.getTiposMascotas();
    }

    this.cargaCompleta = false;
  }

  private toastSuccess(summary: string, detail: string): void {
    this.messageService.clear();
    this.messageService.add({ key: 'tc', severity: 'success', summary, detail });
  }

  private toastError(summary: string, detail: string): void {
    this.messageService.clear();
    this.messageService.add({ key: 'tc', severity: 'error', summary, detail });
  }

  private toastWarn(summary: string, detail: string): void {
    this.messageService.clear();
    this.messageService.add({ key: 'tc', severity: 'warn', summary, detail });
  }
}
