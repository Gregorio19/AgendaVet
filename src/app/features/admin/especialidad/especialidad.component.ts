import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { ProgressSpinner } from 'primeng/progressspinner';
import { TableModule } from 'primeng/table';
import { Toast } from 'primeng/toast';
import { AgendaApiService } from '../../../api/agenda-api.service';

interface EspecialidadLegacy {
  iIdEsp: number;
  sNomEsp: string;
  bEspHab?: boolean;
  [key: string]: unknown;
}

interface EspecialidadCol {
  header: string;
  nombre: string;
}

interface AdminEspecialidadPayload {
  acc: 'N' | 'U';
  idEsp: number;
  nomEsp: string;
  hab: boolean;
  [key: string]: unknown;
}

interface AdminEspecialidadResponse {
  message?: string;
  dataEsp?: EspecialidadLegacy[];
}

/**
 * Página admin /Especilidad. Paridad con EspecialidadComponent legacy:
 * CRUD vía AdministracionEspecialidades y listado GetDatos acc 'E'.
 */
@Component({
  selector: 'app-especialidad',
  standalone: true,
  imports: [FormsModule, Toast, TableModule, ProgressSpinner],
  providers: [MessageService],
  templateUrl: './especialidad.component.html',
  styleUrl: './especialidad.component.scss',
})
export class EspecialidadComponent implements OnInit {
  private readonly api = inject(AgendaApiService);
  private readonly messageService = inject(MessageService);

  cargaCompleta = false;
  editar = false;
  id = 0;
  nombre = '';
  especialidades: EspecialidadLegacy[] = [];

  readonly cols: EspecialidadCol[] = [{ header: 'Nombre', nombre: 'sNomEsp' }];

  ngOnInit(): void {
    this.cargaCompleta = false;
    this.editar = false;
    this.nombre = '';
    void this.traerEspecialidad();
  }

  /** Legacy TraerEspecialidad(). */
  async traerEspecialidad(): Promise<void> {
    this.cargaCompleta = true;
    const respuesta = await this.api.getDatosByAcc('E');
    this.especialidades = (respuesta.dataEsp as EspecialidadLegacy[] | undefined) ?? [];
    this.cargaCompleta = false;
  }

  /** Legacy Especialidad_seleccionado(). */
  especialidadSeleccionada(esp: EspecialidadLegacy): void {
    this.editar = true;
    this.id = esp.iIdEsp;
    this.nombre = esp.sNomEsp;
  }

  /** Legacy AgregarEspecialidad(). */
  async agregarEspecialidad(): Promise<void> {
    this.cargaCompleta = true;

    if (this.nombre.length < 3) {
      this.toastWarn(
        'Nombre invalido',
        'El nombre de la sucursal no puede tener menos de 3 caracteres'
      );
    } else {
      const payload: AdminEspecialidadPayload = {
        acc: 'N',
        idEsp: 0,
        nomEsp: this.nombre,
        hab: true,
      };

      const respuesta = (await this.api.administracionEspecialidades(
        payload
      )) as AdminEspecialidadResponse;
      if (respuesta.message === 'OK') {
        this.especialidades =
          (respuesta.dataEsp as EspecialidadLegacy[] | undefined) ?? this.especialidades;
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

      this.nombre = '';
      this.editar = false;
      this.id = 0;
      await this.traerEspecialidad();
    }

    this.cargaCompleta = false;
  }

  /** Legacy ActualizarEspecialidad(). */
  async actualizarEspecialidad(): Promise<void> {
    this.cargaCompleta = true;

    if (this.nombre.length < 3) {
      this.toastWarn(
        'Nombre invalido',
        'El nombre de la sucursal no puede tener menos de 3 caracteres'
      );
    } else {
      const payload: AdminEspecialidadPayload = {
        acc: 'U',
        idEsp: this.id,
        nomEsp: this.nombre,
        hab: true,
      };

      const respuesta = (await this.api.administracionEspecialidades(
        payload
      )) as AdminEspecialidadResponse;
      if (respuesta.message === 'OK') {
        this.especialidades =
          (respuesta.dataEsp as EspecialidadLegacy[] | undefined) ?? this.especialidades;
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

      this.nombre = '';
      this.editar = false;
      this.id = 0;
      await this.traerEspecialidad();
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
