import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MessageService } from 'primeng/api';
import { DatePicker } from 'primeng/datepicker';
import { ProgressSpinner } from 'primeng/progressspinner';
import { Select } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { Toast } from 'primeng/toast';
import { AgendaApiService } from '../../../api/agenda-api.service';
import { ActCitaRequest } from '../../../core/models/api.models';

interface CatalogDoctor {
  sNombre: string;
  iIdDoc: number | string;
  [key: string]: unknown;
}

interface CatalogSucursal {
  sNombre: string;
  iIdSuc: number | string;
  [key: string]: unknown;
}

interface EstadoCita {
  id: string;
  nombre: string;
}

interface CitaAdminLegacy {
  idcitas: number;
  idcli: number;
  fecAge?: string;
  horAge?: string;
  tipAge?: string;
  nomCli?: string;
  rutCli?: string;
  nomMed?: string;
  nomMas?: string;
  codAge?: string | number;
  estCit?: string;
  numBon?: string | number;
  estCam?: string;
  datCit?: string;
  correo?: string;
  numTel?: string;
  agendas?: EstadoCita;
  [key: string]: unknown;
}

interface CitaCol {
  header: string;
  nombre: string;
}

/**
 * Página admin /AdmCita. Paridad con AdmCitaComponent legacy:
 * consulta GetCitas por doctor/sucursal/rango fechas y acciones updateCitas.
 */
@Component({
  selector: 'app-adm-cita',
  standalone: true,
  imports: [
    FormsModule,
    Select,
    DatePicker,
    TableModule,
    Toast,
    ProgressSpinner,
    RouterLink,
  ],
  providers: [MessageService],
  templateUrl: './adm-cita.component.html',
  styleUrl: './adm-cita.component.scss',
})
export class AdmCitaComponent implements OnInit {
  private readonly api = inject(AgendaApiService);
  private readonly messageService = inject(MessageService);
  private readonly router = inject(Router);

  cargaCompleta = false;
  doctor: CatalogDoctor | null = null;
  sucursal: CatalogSucursal | null = null;
  fechaI: Date | null = null;
  fechaF: Date | null = null;
  citas: CitaAdminLegacy[] | null = null;

  doctores: CatalogDoctor[] = [];
  sucursales: CatalogSucursal[] = [];

  readonly estadosCita: EstadoCita[] = [
    { id: '0', nombre: 'Agendado' },
    { id: '1', nombre: 'Anulado' },
    { id: '2', nombre: 'Atendido' },
    { id: '3', nombre: 'En Espera' },
    { id: '4', nombre: 'No Atendido' },
  ];

  readonly cols: CitaCol[] = [
    { header: 'id', nombre: 'idcitas' },
    { header: 'idcli', nombre: 'idcli' },
    { header: 'Fecha', nombre: 'fecAge' },
    { header: 'Hora', nombre: 'horAge' },
    { header: 'Tipo Agenda', nombre: 'tipAge' },
    { header: 'Cliente', nombre: 'nomCli' },
    { header: 'Rut', nombre: 'rutCli' },
    { header: 'Doctor', nombre: 'nomMed' },
    { header: 'Mascota', nombre: 'nomMas' },
    { header: 'Cod Agenda', nombre: 'codAge' },
    { header: 'Estado', nombre: 'estCit' },
  ];

  readonly globalFilterFields = [
    'fecAge',
    'horAge',
    'NomCli',
    'rutCli',
    'nomMed',
    'nomMas',
    'estCit',
  ];

  ngOnInit(): void {
    void this.getSucursales();
  }

  /** Legacy GetSucursales(). */
  async getSucursales(): Promise<void> {
    this.cargaCompleta = true;
    const respuesta = await this.api.getDatosByAcc('S');

    if (respuesta.status) {
      const primerAtributo = (respuesta.dataSuc as CatalogSucursal[] | undefined) ?? [];
      this.sucursales = [{ sNombre: 'Todas', iIdSuc: '0' }, ...primerAtributo];
      await this.getDoctor();
      this.sucursal = this.sucursales[0] ?? null;
      this.doctor = this.doctores[0] ?? null;
    }

    this.cargaCompleta = false;
  }

  /** Legacy GetDoctor(). */
  async getDoctor(): Promise<void> {
    this.cargaCompleta = true;
    const respuesta = await this.api.getDatosByAcc('D');

    if (respuesta.status) {
      const primerAtributo = (respuesta.dataDoc as CatalogDoctor[] | undefined) ?? [];
      this.doctores = [{ sNombre: 'Todos', iIdDoc: '0' }, ...primerAtributo];
    }

    this.cargaCompleta = false;
  }

  /** Legacy GetAllCitas(). */
  async getAllCitas(): Promise<void> {
    this.cargaCompleta = true;

    if (!this.fechaI || !this.fechaF) {
      this.toastWarn(
        'Faltan datos por llenar',
        'Debe inidicar una fecha de inicio y fecha de fin de la cita a consultar'
      );
    } else if (this.fechaI > this.fechaF) {
      this.toastWarn(
        'Error en fechas',
        'La fecha final no puede ser menor a la inicial'
      );
    } else {
      const parametro = {
        idSuc: parseInt(String(this.sucursal?.iIdSuc ?? '0'), 10),
        idDoc: parseInt(String(this.doctor?.iIdDoc ?? '0'), 10),
        fecIni: this.getHoras(this.fechaI),
        fecFin: this.getHoras(this.fechaF),
      };

      const respuesta = await this.api.getCitas(parametro);
      if (respuesta.status) {
        this.citas = (respuesta.data as CitaAdminLegacy[] | undefined) ?? [];
      }
    }

    this.cargaCompleta = false;
  }

  /** Legacy cambiotipoagenda(). */
  cambioTipoAgenda(): void {
    setTimeout(() => {
      if (!this.citas) return;
      for (const element of this.citas) {
        if (element.agendas === undefined) continue;

        element.estCit = element.agendas.nombre;
        const actCita: ActCitaRequest = {
          acc: 'E',
          idcita: element.idcitas,
          estado: parseInt(element.agendas.id, 10),
          camDatCli: false,
          numBon: 0,
        };
        void this.api.updateCitas(actCita);
        element.agendas = undefined;
      }
    }, 200);
  }

  /** Legacy ActNBono(). */
  actNBono(nBono: string | number | undefined, idCita: number, row: CitaAdminLegacy): void {
    setTimeout(async () => {
      const actCita: ActCitaRequest = {
        acc: 'B',
        idcita: idCita,
        estado: 0,
        camDatCli: false,
        numBon: parseInt(String(nBono ?? ''), 10),
      };

      const resp = await this.api.updateCitas(actCita);
      if (resp.status === false) {
        row.numBon = '';
        this.toastWarn('Error N° Bono', String(resp.message ?? ''));
      } else {
        this.toastSuccess(
          'Cita Actualizada',
          'La cita a Actualizado el numero de bono correctamente'
        );
      }
    }, 300);
  }

  /** Legacy ActNCita(). */
  actNCita(idCita: number, idCli: number): void {
    localStorage.setItem('idcli', String(idCli));
    setTimeout(async () => {
      const actCita: ActCitaRequest = {
        acc: 'C',
        idcita: idCita,
        estado: 0,
        camDatCli: false,
        numBon: parseInt(String(idCita), 10),
      };
      await this.api.updateCitas(actCita);
    }, 300);
  }

  /** Legacy irFicha(): guarda bono y datos de la cita para /FichaTenica. */
  irFicha(nBono: string | number | undefined, row?: CitaAdminLegacy): void {
    localStorage.setItem('NBono', String(nBono ?? ''));
    if (row) {
      localStorage.setItem('idCitaBono', String(row.idcitas ?? ''));
      localStorage.setItem('RutFicha', String(row.rutCli ?? ''));
    }
    void this.router.navigate(['/FichaTenica']);
  }

  /** Legacy textotooltip(). */
  textoTooltip(row: CitaAdminLegacy, index: number): string {
    if (index > 6) {
      return `Detalle cita: ${String(row.datCit ?? '')}`;
    }
    return `Correo cliente: ${String(row.correo ?? '')} Telefono cliente: ${String(row.numTel ?? '')}`;
  }

  /** Legacy gethoras(). */
  private getHoras(fecha: Date): string {
    const day = fecha.getDate();
    const day2 = day < 10 ? `0${day}` : String(day);
    const month = fecha.getMonth() + 1;
    const year = fecha.getFullYear();

    if (month < 10) {
      return `${year}-0${month}-${day2}`;
    }
    return `${year}-${month}-${day2}`;
  }

  private toastSuccess(summary: string, detail: string): void {
    this.messageService.clear();
    this.messageService.add({ key: 'tc', severity: 'success', summary, detail });
  }

  private toastWarn(summary: string, detail: string): void {
    this.messageService.clear();
    this.messageService.add({ key: 'tc', severity: 'warn', summary, detail });
  }
}
