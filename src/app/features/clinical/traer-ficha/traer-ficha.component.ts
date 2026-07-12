import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MessageService } from 'primeng/api';
import { DatePicker } from 'primeng/datepicker';
import { Select } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { Toast } from 'primeng/toast';
import { AgendaApiService } from '../../../api/agenda-api.service';
import { CrearFichaComponent } from '../crear-ficha/crear-ficha.component';

interface CatalogDoctor {
  sNombre: string;
  iIdDoc: number;
  [key: string]: unknown;
}

interface CatalogSucursal {
  sNombre: string;
  iIdSuc: number;
  [key: string]: unknown;
}

interface CatalogCliente {
  iIdCli: number;
  sRutCli: string;
  [key: string]: unknown;
}

interface FichaCitaLegacy {
  IdFicha: number;
  NombreCli: string;
  RutCli: string;
  NombreDoc: string;
  NombreSuc: string;
  NroBono: string | number;
  FechaFicha: string;
  HoraFicha: string;
  [key: string]: unknown;
}

interface FichaCol {
  header: string;
  nombre: string;
}

/**
 * Página /TraerFichaTenica. Paridad con TraerFichaComponent legacy:
 * filtros, ObtenerCitasMedicas y ficha embebida en modo lectura.
 */
@Component({
  selector: 'app-traer-ficha',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    Select,
    DatePicker,
    TableModule,
    Toast,
    CrearFichaComponent,
  ],
  providers: [MessageService],
  templateUrl: './traer-ficha.component.html',
  styleUrl: './traer-ficha.component.scss',
})
export class TraerFichaComponent implements OnInit {
  private readonly api = inject(AgendaApiService);
  private readonly messageService = inject(MessageService);

  modoVista = true;
  idFichaT = 0;
  imprimir = false;

  doctores: CatalogDoctor[] = [];
  sucursales: CatalogSucursal[] = [];
  clientes: CatalogCliente[] = [];

  doctor: CatalogDoctor | null = null;
  sucursal: CatalogSucursal | null = null;
  cliente: CatalogCliente | null = null;
  bono = '';
  fechaI: Date | null = null;
  fechaF: Date | null = null;

  citas: FichaCitaLegacy[] | null = null;
  private itemsArray: FichaCitaLegacy[] = [];

  readonly cols: FichaCol[] = [
    { header: 'Id', nombre: 'IdFicha' },
    { header: 'Cliente', nombre: 'NombreCli' },
    { header: 'Rut', nombre: 'RutCli' },
    { header: 'Doctor', nombre: 'NombreDoc' },
    { header: 'Sucursal', nombre: 'NombreSuc' },
    { header: 'N° Bono', nombre: 'NroBono' },
    { header: 'Fecha', nombre: 'FechaFicha' },
    { header: 'Hora', nombre: 'HoraFicha' },
  ];

  ngOnInit(): void {
    void this.getSucursales();
  }

  async getSucursales(): Promise<void> {
    const respuesta = await this.api.getDatosByAcc('S');
    const lista = (respuesta.dataSuc as CatalogSucursal[] | undefined) ?? [];
    this.sucursales = [{ sNombre: 'Todas', iIdSuc: 0 }, ...lista];
    await this.getDoctor();
    await this.getClientes();
    this.sucursal = this.sucursales[0] ?? null;
    this.doctor = this.doctores[0] ?? null;
    this.cliente = this.clientes[0] ?? null;
  }

  async getClientes(): Promise<void> {
    const respuesta = await this.api.getDatosByAcc('C');
    const lista = (respuesta.dataCli as CatalogCliente[] | undefined) ?? [];
    this.clientes = [{ iIdCli: 0, sRutCli: 'Todos' }, ...lista];
  }

  async getDoctor(): Promise<void> {
    const respuesta = await this.api.getDatosByAcc('D');
    const lista = (respuesta.dataDoc as CatalogDoctor[] | undefined) ?? [];
    this.doctores = [{ sNombre: 'Todos', iIdDoc: 0 }, ...lista];
  }

  async getAllCitas(): Promise<void> {
    if (!this.fechaI || !this.fechaF) {
      this.toast(
        'warn',
        'Faltan datos por llenar',
        'Debe inidicar una fecha de inicio y fecha de fin de la cita a consultar'
      );
      return;
    }
    if (this.fechaI > this.fechaF) {
      this.toast('warn', 'Error en fechas', 'La fecha final no puede ser menor a la inicial');
      return;
    }

    const parametro = {
      iIdSuc: this.sucursal?.iIdSuc ?? 0,
      iIdDoc: this.doctor?.iIdDoc ?? 0,
      iNumBono: this.bono ? parseInt(this.bono, 10) || 0 : 0,
      sFecIni: this.getFechas(this.fechaI),
      sFecFin: this.getFechas(this.fechaF),
      sRutCli: this.cliente?.iIdCli ?? 0,
    };

    const respuesta = await this.api.obtenerCitasMedicas(parametro);
    const raw = typeof respuesta === 'string' ? respuesta : JSON.stringify(respuesta);
    try {
      const citas = JSON.parse(raw) as FichaCitaLegacy[];
      this.citas = Array.isArray(citas) ? citas : [];
      this.itemsArray = this.citas;
    } catch {
      this.citas = ((respuesta as { data?: FichaCitaLegacy[] }).data as FichaCitaLegacy[]) ?? [];
      this.itemsArray = this.citas;
    }
  }

  fichaSeleccionada(row: FichaCitaLegacy): void {
    this.idFichaT = Number(row.IdFicha ?? 0);
    localStorage.setItem('NBono', String(row.NroBono ?? ''));
    localStorage.setItem('RutFicha', String(row.RutCli ?? ''));
  }

  getDatosImpresion(imprimiendo: boolean): void {
    this.imprimir = imprimiendo;
  }

  private getFechas(date: Date): string {
    const day2 = date.getDate();
    const day = day2 < 10 ? `0${day2}` : String(day2);
    const month = date.getMonth() + 1;
    const year = date.getFullYear();
    return month < 10 ? `${year}-0${month}-${day}` : `${year}-${month}-${day}`;
  }

  private toast(severity: 'success' | 'info' | 'warn' | 'error', summary: string, detail: string): void {
    this.messageService.clear();
    this.messageService.add({ key: 'tc', severity, summary, detail });
  }
}
