import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MessageService } from 'primeng/api';
import { AutoComplete, AutoCompleteCompleteEvent } from 'primeng/autocomplete';
import { ProgressSpinner } from 'primeng/progressspinner';
import { Toast } from 'primeng/toast';
import { AgendaApiService } from '../../../api/agenda-api.service';
import { FichaMedicaApiService } from '../../../api/ficha-medica-api.service';
import { formatRut, stripRut } from '../../../shared/utils/rut.util';

interface ClienteListaLegacy {
  iIdCli: number;
  sRutCli: string;
  sNombre: string;
  sMail: string;
  dfechNac: string;
  sNumTel: string;
  sDirec: string;
  iIdPrev: number;
  btit: boolean;
  sSexo: string;
}

interface PrevisionLegacy {
  iIdPrev: number;
  sNombre: string;
}

interface SectorLegacy {
  iIdsec: number;
  sSector: string;
}

interface MedicamentoLegacy {
  iIdmed: number;
  sMedic: string;
  sGraMed: string;
}

interface RevisionAgregada {
  id: number | string;
  Nombre: string;
  Valor: string;
}

interface TratamientoItem {
  id: number | string;
  Farmaco: string;
  Gramaje: string;
  Posologia: string;
}

interface FichaMedicaLegacy {
  motCons?: string;
  enfActual?: string;
  antec?: string;
  lisDia?: string;
  metComp?: string;
  freCard?: number;
  tenArt?: string;
  freRes?: number;
  temp?: number;
  peso?: number;
  altura?: number;
  imc?: number;
  detSec?: string;
  detTrat?: string;
  idCli?: number;
  idCit?: number;
  idDoc?: number;
  NroBono?: string | number;
  sRutCli?: string;
  [key: string]: unknown;
}

/**
 * Página /FichaTenica. Paridad con CrearFichaComponent legacy:
 * carga cliente por RutFicha, formulario clínico completo y
 * InsertarFichaMedica con sectores y medicamentos dinámicos.
 */
@Component({
  selector: 'app-crear-ficha',
  standalone: true,
  imports: [FormsModule, RouterLink, AutoComplete, Toast, ProgressSpinner],
  providers: [MessageService],
  templateUrl: './crear-ficha.component.html',
  styleUrl: './crear-ficha.component.scss',
})
export class CrearFichaComponent implements OnInit, OnChanges {
  private readonly agendaApi = inject(AgendaApiService);
  private readonly fichaApi = inject(FichaMedicaApiService);
  private readonly messages = inject(MessageService);

  @Input() modoVista = false;
  @Input() idFichaT = 0;
  @Output() impresion = new EventEmitter<boolean>();

  readonly cargaCompleta = signal(false);
  imprimiendo = false;

  nBono = '';
  private idCita = 0;
  private idDoctor = 0;
  private idCli = 0;

  rut = '';
  nombre = '';
  correo = '';
  numTel = '';
  direccion = '';
  fechaN = '';
  sexo = '';
  prevision: PrevisionLegacy | null = null;
  rutValido = false;

  motivoConsulta = '';
  enfermedadAct = '';
  antecedentes = '';
  diagnostico = '';
  metodoComple = '';
  frecuenciaCar: number | null = null;
  tensionArterial = '';
  frecuenciaRes: number | null = null;
  temperatura: number | null = null;
  peso: number | null = null;
  altura: number | null = null;
  imc: number | null = null;

  revisionesSist: SectorLegacy[] = [];
  medicamentos: MedicamentoLegacy[] = [];
  revisionSelect = '';
  medicamentoSelect = '';
  resultadoFilter: string[] = [];
  resultadoMedFilter: string[] = [];
  revisionesAgregadas: RevisionAgregada[] = [];
  tratamiento: TratamientoItem[] = [];

  private clientes: ClienteListaLegacy[] = [];
  private previsiones: PrevisionLegacy[] = [];

  async ngOnInit(): Promise<void> {
    await this.inicializarDatos();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['idFichaT'] && !changes['idFichaT'].firstChange && this.idFichaT > 0) {
      void this.cargarContextoDesdeTraerFicha();
    }
  }

  private async inicializarDatos(): Promise<void> {
    if (!this.modoVista) {
      this.nBono = localStorage.getItem('NBono') ?? '';
      this.rut = localStorage.getItem('RutFicha') ?? '';
      this.idCita = parseInt(localStorage.getItem('idCitaBono') ?? '0', 10) || 0;
      this.idDoctor = parseInt(localStorage.getItem('iddoclog') ?? '0', 10) || 0;
    } else {
      this.nBono = localStorage.getItem('NBono') ?? '';
      this.rut = localStorage.getItem('RutFicha') ?? '';
    }

    this.cargaCompleta.set(true);
    try {
      await Promise.all([this.cargarClientes(), this.cargarRevisiones(), this.cargarMedicamentos()]);
      if (this.idFichaT > 0) {
        await this.cargarFichaExistente();
      } else if (this.nBono && !this.rut) {
        await this.obtenerDatosBono();
      }
      if (this.rut) {
        this.compararCliente();
      }
    } catch {
      this.toast('error', 'Error', 'No se pudieron cargar los datos iniciales');
    } finally {
      this.cargaCompleta.set(false);
    }
  }

  private async cargarContextoDesdeTraerFicha(): Promise<void> {
    this.nBono = localStorage.getItem('NBono') ?? '';
    this.rut = localStorage.getItem('RutFicha') ?? '';
    this.cargaCompleta.set(true);
    try {
      if (this.rut) {
        this.compararCliente();
      }
      await this.cargarFichaExistente();
    } catch {
      this.toast('error', 'Error', 'No se pudo cargar la ficha seleccionada');
    } finally {
      this.cargaCompleta.set(false);
    }
  }

  private async cargarFichaExistente(): Promise<void> {
    if (this.idFichaT <= 0) return;

    let ficha: FichaMedicaLegacy | null = null;

    const porId = await this.fichaApi.insertarFichaMedica({
      acc: 'L',
      idFichM: this.idFichaT,
    });
    ficha = this.extraerFicha(porId);

    if (!ficha) {
      const porBono = await this.fichaApi.obtenerDatosCitaFicha({
        id: 'f',
        idestado: String(this.idFichaT),
      });
      ficha = this.extraerFicha(porBono);
    }

    if (!ficha) return;

    this.motivoConsulta = String(ficha.motCons ?? '');
    this.enfermedadAct = String(ficha.enfActual ?? '');
    this.antecedentes = String(ficha.antec ?? '');
    this.diagnostico = String(ficha.lisDia ?? '');
    this.metodoComple = String(ficha.metComp ?? '');
    this.frecuenciaCar = ficha.freCard ?? null;
    this.tensionArterial = String(ficha.tenArt ?? '');
    this.frecuenciaRes = ficha.freRes ?? null;
    this.temperatura = ficha.temp ?? null;
    this.peso = ficha.peso ?? null;
    this.altura = ficha.altura ?? null;
    this.imc = ficha.imc ?? null;
    this.idCli = Number(ficha.idCli ?? this.idCli);
    this.idCita = Number(ficha.idCit ?? this.idCita);
    this.idDoctor = Number(ficha.idDoc ?? this.idDoctor);

    if (ficha.NroBono != null) {
      this.nBono = String(ficha.NroBono);
    }
    if (ficha.sRutCli) {
      this.rut = String(ficha.sRutCli);
      this.compararCliente();
    }

    this.revisionesAgregadas = this.parseRevisiones(ficha.detSec ?? '');
    this.tratamiento = this.parseTratamiento(ficha.detTrat ?? '');
  }

  private extraerFicha(resp: unknown): FichaMedicaLegacy | null {
    if (!resp || typeof resp !== 'object') return null;
    const obj = resp as Record<string, unknown>;
    if (obj['data'] && typeof obj['data'] === 'object') {
      return obj['data'] as FichaMedicaLegacy;
    }
    if (obj['motCons'] != null || obj['detSec'] != null) {
      return obj as FichaMedicaLegacy;
    }
    return null;
  }

  private parseRevisiones(detalle: string): RevisionAgregada[] {
    if (!detalle.trim()) return [];

    return detalle.split('|').map((parte) => {
      const segmentos = parte.split('~');
      return {
        id: segmentos[0] ?? '0',
        Nombre: segmentos[1] ?? '',
        Valor: segmentos[2] ?? '',
      };
    });
  }

  private parseTratamiento(detalle: string): TratamientoItem[] {
    if (!detalle.trim()) return [];

    return detalle.split('|').map((parte) => {
      const segmentos = parte.split('~');
      const id = segmentos[0] ?? '0';
      const med = this.medicamentos.find((m) => String(m.iIdmed) === String(id));
      return {
        id,
        Farmaco: med?.sMedic ?? segmentos[1] ?? '',
        Gramaje: med?.sGraMed ?? '',
        Posologia: segmentos[1] ?? '',
      };
    });
  }

  devolverListaRevision(event: AutoCompleteCompleteEvent): void {
    const valor = this.revisionSelect ?? event.query ?? '';
    this.resultadoFilter = this.revisionesSist
      .filter((s) => s.sSector.toLowerCase().includes(String(valor).toLowerCase()))
      .map((s) => s.sSector);
  }

  devolverListaMedicamento(event: AutoCompleteCompleteEvent): void {
    const valor = this.medicamentoSelect ?? event.query ?? '';
    this.resultadoMedFilter = this.medicamentos
      .filter((m) => `${m.sMedic} ${m.sGraMed}`.toLowerCase().includes(String(valor).toLowerCase()))
      .map((m) => `${m.sMedic} ${m.sGraMed}`);
  }

  agregarRevision(event?: KeyboardEvent): void {
    if (event && event.key !== 'Enter') return;
    if (!this.revisionSelect?.trim()) return;

    const valor = this.revisionSelect.trim();
    const sector = this.revisionesSist.find((s) => s.sSector.toLowerCase().includes(valor.toLowerCase()));
    if (sector) {
      this.revisionesAgregadas.push({ id: sector.iIdsec, Nombre: valor, Valor: '' });
    } else {
      this.revisionesAgregadas.push({ id: 0, Nombre: valor, Valor: '' });
    }
    this.revisionSelect = '';
    this.resultadoFilter = [];
  }

  agregarTratamiento(event?: KeyboardEvent): void {
    if (event && event.key !== 'Enter') return;
    if (!this.medicamentoSelect?.trim()) return;

    const valor = this.medicamentoSelect.trim();
    const med = this.medicamentos.find(
      (m) => `${m.sMedic} ${m.sGraMed}`.toLowerCase() === valor.toLowerCase()
    );
    if (med) {
      this.tratamiento.push({
        id: med.iIdmed,
        Farmaco: med.sMedic,
        Gramaje: med.sGraMed,
        Posologia: '',
      });
    } else {
      this.tratamiento.push({ id: 0, Farmaco: valor, Gramaje: '', Posologia: '' });
    }
    this.medicamentoSelect = '';
    this.resultadoMedFilter = [];
  }

  async printDiv(): Promise<void> {
    this.imprimiendo = true;
    this.impresion.emit(true);
    await this.delay(300);
    window.print();
    this.imprimiendo = false;
    this.impresion.emit(false);
  }

  async agregarFicha(): Promise<void> {
    if (!this.idCli) {
      this.toast('warn', 'Cliente no encontrado', 'Debe tener un cliente válido para guardar la ficha');
      return;
    }
    if (!this.idCita) {
      this.toast('warn', 'Cita no encontrada', 'No se encontró la cita asociada al bono');
      return;
    }

    this.cargaCompleta.set(true);
    try {
      let tratamientoFicha = '';
      let revisionesFicha = '';

      for (let i = 0; i < this.tratamiento.length; i++) {
        const item = this.tratamiento[i];
        if (item.id === 0 || item.id === '0') {
          await this.agregarMedicamento(item);
        }
        tratamientoFicha += (i === 0 ? '' : '|') + `${item.id}~${item.Posologia}`;
      }

      for (let i = 0; i < this.revisionesAgregadas.length; i++) {
        const item = this.revisionesAgregadas[i];
        if (item.id === 0 || item.id === '0') {
          await this.agregarSector(item.Nombre);
        }
        revisionesFicha += (i === 0 ? '' : '|') + `${item.id}~${item.Nombre}`;
      }

      const payload = {
        acc: 'N',
        idFichM: 0,
        idCli: this.idCli,
        idCit: this.idCita,
        idDoc: this.idDoctor,
        motCons: this.motivoConsulta,
        enfActual: this.enfermedadAct,
        antec: this.antecedentes,
        lisDia: this.diagnostico,
        metComp: this.metodoComple,
        freCard: parseInt(String(this.frecuenciaCar ?? 0), 10) || 0,
        tenArt: this.tensionArterial,
        freRes: parseInt(String(this.frecuenciaRes ?? 0), 10) || 0,
        temp: parseFloat(String(this.temperatura ?? 0)) || 0,
        peso: parseInt(String(this.peso ?? 0), 10) || 0,
        altura: parseInt(String(this.altura ?? 0), 10) || 0,
        imc: parseInt(String(this.imc ?? 0), 10) || 0,
        detSec: revisionesFicha,
        detTrat: tratamientoFicha,
      };

      const resp = await this.fichaApi.insertarFichaMedica(payload);
      if ((resp as { status?: boolean }).status !== false) {
        this.toast('success', 'Ficha guardada', 'La ficha clínica se registró correctamente');
      } else {
        this.toast('error', 'Error', String((resp as { message?: string }).message ?? 'No se pudo guardar la ficha'));
      }
    } catch {
      this.toast('error', 'Error', 'No se pudo guardar la ficha clínica');
    } finally {
      this.cargaCompleta.set(false);
    }
  }

  private async cargarClientes(): Promise<void> {
    const resp = await this.agendaApi.getDatosByAcc('C');
    if (resp.status && resp['dataCli']) {
      this.clientes = resp['dataCli'] as ClienteListaLegacy[];
      await this.cargarPrevisiones();
    }
  }

  private async cargarPrevisiones(): Promise<void> {
    const resp = await this.agendaApi.getDatosByAcc('P');
    if (resp.status && resp['dataPre']) {
      this.previsiones = resp['dataPre'] as PrevisionLegacy[];
    }
  }

  private async cargarRevisiones(): Promise<void> {
    const resp = await this.fichaApi.administracionSectores({ acc: 'L' });
    if ((resp as { data?: SectorLegacy[] }).data) {
      this.revisionesSist = (resp as { data: SectorLegacy[] }).data;
    }
  }

  private async cargarMedicamentos(): Promise<void> {
    const resp = await this.fichaApi.administracionMedicamentos({ acc: 'L' });
    if ((resp as { data?: MedicamentoLegacy[] }).data) {
      this.medicamentos = (resp as { data: MedicamentoLegacy[] }).data;
    }
  }

  private async obtenerDatosBono(): Promise<void> {
    const resp = await this.fichaApi.obtenerDatosCitaFicha({
      id: 'e',
      idestado: this.nBono.toString(),
    });
    const raw = typeof resp === 'string' ? resp : JSON.stringify(resp);
    const datos = JSON.parse(raw) as Array<{ Idcli: number; IdDoc: number; IdCita: number }>;
    if (!datos?.length) return;

    this.idCita = Number(datos[0].IdCita ?? this.idCita);
    this.idDoctor = Number(datos[0].IdDoc ?? this.idDoctor);
    localStorage.setItem('idCitaBono', String(this.idCita));

    const cliente = this.clientes.find((c) => c.iIdCli === datos[0].Idcli);
    if (cliente) {
      this.rut = cliente.sRutCli;
      localStorage.setItem('RutFicha', this.rut);
      this.compararCliente();
    }
  }

  private compararCliente(): void {
    const nrut = stripRut(this.rut);
    let encontrado = false;

    for (const element of this.clientes) {
      if (stripRut(element.sRutCli) === nrut) {
        encontrado = true;
        this.idCli = element.iIdCli;
        this.nombre = element.sNombre;
        this.correo = element.sMail;
        this.fechaN = new Date(String(element.dfechNac)).toLocaleDateString('es-CL');
        this.numTel = element.sNumTel;
        this.direccion = element.sDirec;
        this.prevision = this.previsiones.find((p) => p.iIdPrev === element.iIdPrev) ?? null;
        this.sexo = element.sSexo === 'F' ? 'Femenino' : 'Masculino';
        this.rutValido = true;
        this.rut = formatRut(this.rut);
        break;
      }
    }

    if (!encontrado) {
      this.rutValido = false;
      this.toast(
        'warn',
        'Cliente no encontrado',
        'El cliente no se encuentra registrado, por favor ingrese sus datos y agreguelo para continuar.'
      );
    }
  }

  private async agregarSector(sector: string): Promise<void> {
    await this.fichaApi.administracionSectores({ acc: 'N', idSec: 0, nomSec: sector });
  }

  private async agregarMedicamento(medicamento: TratamientoItem): Promise<void> {
    await this.fichaApi.administracionMedicamentos({
      acc: 'N',
      idMed: 0,
      nomMed: medicamento.Farmaco,
      graMed: medicamento.Gramaje,
    });
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private toast(severity: 'success' | 'info' | 'warn' | 'error', summary: string, detail: string): void {
    this.messages.clear();
    this.messages.add({ key: 'tc', severity, summary, detail });
  }
}
