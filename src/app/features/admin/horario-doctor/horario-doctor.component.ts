import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { DatePicker } from 'primeng/datepicker';
import { ProgressSpinner } from 'primeng/progressspinner';
import { Select } from 'primeng/select';
import { Toast } from 'primeng/toast';
import { AgendaApiService } from '../../../api/agenda-api.service';

interface CatalogDoctor {
  sNombre: string;
  iIdDoc?: number;
  [key: string]: unknown;
}

interface CatalogSucursal {
  sNombre: string;
  iIdSuc?: number;
  iHini?: number;
  iHfin?: number;
  [key: string]: unknown;
}

interface CatalogEspecialidad {
  sNomEsp: string;
  iIdEsp?: number;
  [key: string]: unknown;
}

interface HoraOption {
  Hora: string;
}

interface MinutoOption {
  Minuto: string;
}

interface MinConsultaOption {
  min: string;
}

interface DiaElegido {
  dia: string;
  mostrar: boolean;
  previo: boolean;
  jornada1HI: string;
  jornada1MI: string;
  jornada1HF: string;
  jornada1MF: string;
  jornada2HI: string;
  jornada2MI: string;
  jornada2HF: string;
  jornada2MF: string;
}

interface TooltipDia {
  dia: string;
  jornada: string;
}

function formatYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseYmd(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function pad2(value: string | number): string {
  const n = Number(value);
  return n < 10 ? `0${n}` : String(n);
}

/**
 * Página admin /HorarioDoctor. Paridad con AregarHDocComponent legacy:
 * calendario por fechas, jornadas y POST InsertarHorasMedicosXFechas / ActualizarHoras.
 */
@Component({
  selector: 'app-horario-doctor',
  standalone: true,
  imports: [FormsModule, Toast, Select, DatePicker, ProgressSpinner],
  providers: [MessageService],
  templateUrl: './horario-doctor.component.html',
  styleUrl: './horario-doctor.component.scss',
})
export class HorarioDoctorComponent implements OnInit {
  private readonly api = inject(AgendaApiService);
  private readonly messageService = inject(MessageService);

  cargaCompleta = false;
  agregarH = true;
  pressDoctor = false;
  pressEspecialidad = false;
  pressSucursal = false;
  pressTiempo = false;

  hdocSend = '';
  invalidDates: Date[] = [];
  worksDate: Date[] = [];
  diasAgendaAnterior: Date[] = [];
  diasElegidos: DiaElegido[] = [];
  listaTooltip: TooltipDia[] = [];
  tooltipShow = '';
  diaEditar = '';
  diasF = 30;

  doctores: CatalogDoctor[] = [];
  sucursales: CatalogSucursal[] = [];
  especialidades: CatalogEspecialidad[] = [];

  doctor: CatalogDoctor | null = null;
  sucursal: CatalogSucursal | null = null;
  especialidad: CatalogEspecialidad | null = null;
  horario: MinConsultaOption | null = null;
  calendarHorario: Date | null = null;

  jornada1HI: HoraOption = { Hora: '00' };
  jornada1MI: MinutoOption = { Minuto: '00' };
  jornada1HF: HoraOption = { Hora: '00' };
  jornada1MF: MinutoOption = { Minuto: '00' };
  jornada2HI: HoraOption = { Hora: '00' };
  jornada2MI: MinutoOption = { Minuto: '00' };
  jornada2HF: HoraOption = { Hora: '00' };
  jornada2MF: MinutoOption = { Minuto: '00' };

  readonly minutosConsulta: MinConsultaOption[] = [
    { min: 'seleccione' },
    { min: '10' },
    { min: '15' },
    { min: '20' },
    { min: '25' },
    { min: '30' },
    { min: '35' },
    { min: '40' },
    { min: '45' },
    { min: '50' },
    { min: '55' },
    { min: '60' },
  ];

  readonly minutosInicio: MinutoOption[] = [
    { Minuto: '00' },
    { Minuto: '05' },
    { Minuto: '10' },
    { Minuto: '15' },
    { Minuto: '20' },
    { Minuto: '25' },
    { Minuto: '30' },
    { Minuto: '35' },
    { Minuto: '40' },
    { Minuto: '45' },
    { Minuto: '50' },
    { Minuto: '55' },
  ];

  horas: HoraOption[] = [{ Hora: '00' }];

  ngOnInit(): void {
    this.resetJornadas();
    void this.getDoctores();
  }

  onDoctorChange(): void {
    void this.changePress('D');
  }

  onEspecialidadChange(): void {
    void this.changePress('E');
  }

  onSucursalChange(): void {
    void this.changePress('S');
  }

  onTiempoChange(): void {
    void this.changePress('T');
  }

  /** Legacy AgergarEditar(). */
  async agregarEditar(agrEdt: boolean): Promise<void> {
    this.agregarH = agrEdt;
    this.pressDoctor = false;
    this.pressEspecialidad = false;
    this.pressTiempo = false;
    this.pressSucursal = false;
    this.invalidDates = [];
    this.worksDate = [];
    this.diasElegidos = [];
    this.listaTooltip = [];
    this.tooltipShow = '';
    this.diaEditar = '';
    this.hdocSend = '';
    this.doctor = this.doctores[0] ?? null;
    this.resetJornadas();
  }

  /** Legacy changePress(). */
  async changePress(presionado: 'D' | 'E' | 'S' | 'T'): Promise<void> {
    if (presionado === 'D') {
      this.horario = null;
      this.sucursal = null;
      this.especialidad = null;
      this.pressEspecialidad = false;
      this.pressTiempo = false;
      this.pressSucursal = false;
      this.pressDoctor = true;
    }
    if (presionado === 'E') {
      this.pressEspecialidad = true;
      this.horario = null;
      this.sucursal = null;
      this.pressTiempo = false;
      this.pressSucursal = false;
    }
    if (presionado === 'S') {
      this.invalidDates = [];
      this.worksDate = [];
      this.diasElegidos = [];
      this.listaTooltip = [];
      this.tooltipShow = '';
      this.diaEditar = '';
      this.hdocSend = '';
      this.resetJornadas();
      await this.ordenarHorarios();
      this.pressTiempo = false;
      this.horario = null;
    }
    if (presionado === 'T') {
      this.pressTiempo = true;
    }
  }

  /** Legacy GetDoctores(). */
  async getDoctores(): Promise<void> {
    this.cargaCompleta = true;
    const respuesta = await this.api.getDatosByAcc('D');
    await this.getEspecialidad();
    await this.getSucursales();
    const primerAtributo = (respuesta.dataDoc as CatalogDoctor[] | undefined) ?? [];
    this.doctores = [{ sNombre: 'Seleccione' }, ...primerAtributo];
    this.doctor = this.doctores[0] ?? null;
    this.sucursal = this.sucursales[0] ?? null;
    this.especialidad = this.especialidades[0] ?? null;
    this.cargaCompleta = false;
  }

  async getSucursales(): Promise<void> {
    const respuesta = await this.api.getDatosByAcc('S');
    const primerAtributo = (respuesta.dataSuc as CatalogSucursal[] | undefined) ?? [];
    this.sucursales = [{ sNombre: 'Seleccione' }, ...primerAtributo];
  }

  async getEspecialidad(): Promise<void> {
    const respuesta = await this.api.getDatosByAcc('E');
    const primerAtributo = (respuesta.dataEsp as CatalogEspecialidad[] | undefined) ?? [];
    this.especialidades = [{ sNomEsp: 'Seleccione' }, ...primerAtributo];
  }

  /** Legacy OrdenarHorarios(). */
  ordenarHorarios(): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        this.horas = [{ Hora: '00' }];
        const hIni = this.sucursal?.iHini ?? 0;
        const hFin = this.sucursal?.iHfin ?? 0;
        for (let index = hIni; index < hFin; index++) {
          this.horas.push({ Hora: index < 10 ? `0${index}` : String(index) });
        }
        void this.traerHorarios().then(resolve);
      }, 200);
    });
  }

  /** Legacy TraerHorarios(). */
  async traerHorarios(): Promise<void> {
    this.listaTooltip = [];
    this.cargaCompleta = true;
    await this.delay(200);

    const resphm = await this.api.getHorariosAgenda({
      idDoc: this.doctor?.iIdDoc ?? 0,
      idSuc: this.sucursal?.iIdSuc ?? 0,
      idEsp: this.especialidad?.iIdEsp ?? 0,
    });

    if (resphm.status === true) {
      this.diasF = Number(resphm.iAgeDias ?? 30);
      this.horario = { min: String(resphm.iTpoAte ?? '') };
      const sHorarios = String(resphm.sHorarios ?? '');
      const diahora = sHorarios.split(';').filter(Boolean);
      for (const element of diahora) {
        const parts = element.split(',');
        const date = parts[0];
        const parsed = parseYmd(date);
        this.worksDate.push(parsed);
        this.diasAgendaAnterior.push(parsed);
        const horai = pad2(parts[1] ?? '0');
        const mini = pad2(parts[2] ?? '0');
        const horaf = pad2(parts[3] ?? '0');
        const minf = pad2(parts[4] ?? '0');
        this.listaTooltip.push({
          dia: date,
          jornada: `${horai}:${mini} a ${horaf}:${minf}`,
        });
      }
    }

    this.pressTiempo = true;
    this.pressSucursal = true;
    this.cargaCompleta = false;
  }

  checkDateForWork(date: { year: number; month: number; day: number }): boolean {
    const calendarDate = new Date(date.year, date.month, date.day);
    calendarDate.setHours(0, 0, 0, 0);
    return this.worksDate.some((item) => item.getTime() === calendarDate.getTime());
  }

  /** Legacy onSelect(). */
  onSelect(event: Date): boolean | void {
    const fechaSelect = formatYmd(event);
    const fechatoday = formatYmd(new Date());
    if (this.validarDiaSelect(fechaSelect, fechatoday) === false) {
      return false;
    }

    if (this.agregarH === false) {
      for (const element of this.worksDate) {
        if (formatYmd(element) === fechaSelect) {
          this.diaEditar = fechaSelect;
          let contjornada = 0;
          for (const element2 of this.listaTooltip) {
            if (element2.dia === this.diaEditar) {
              const jorna = element2.jornada.split(' a ');
              if (contjornada === 0) {
                this.jornada1HI = { Hora: jorna[0].split(':')[0] };
                this.jornada1MI = { Minuto: jorna[0].split(':')[1] };
                this.jornada1HF = { Hora: jorna[1].split(':')[0] };
                this.jornada1MF = { Minuto: jorna[1].split(':')[1] };
              } else {
                this.jornada2HI = { Hora: jorna[0].split(':')[0] };
                this.jornada2MI = { Minuto: jorna[0].split(':')[1] };
                this.jornada2HF = { Hora: jorna[1].split(':')[0] };
                this.jornada2MF = { Minuto: jorna[1].split(':')[1] };
              }
              contjornada++;
            }
          }
        }
      }
      return true;
    }

    this.diasElegidos.push({
      dia: fechaSelect,
      mostrar: true,
      previo: false,
      jornada1HI: '00',
      jornada1MI: '00',
      jornada1HF: '00',
      jornada1MF: '00',
      jornada2HI: '00',
      jornada2MI: '00',
      jornada2HF: '00',
      jornada2MF: '00',
    });
    this.diasElegidos.sort((a, b) => (a.dia < b.dia ? -1 : a.dia > b.dia ? 1 : 0));
    this.worksDate.push(new Date(event));
  }

  /** Legacy validardiaselect(). */
  validarDiaSelect(fechaSelect: string, fechatoday: string): boolean | undefined {
    const [yS, mS, dS] = fechaSelect.split('-');
    const [yT, mT, dT] = fechatoday.split('-');

    if (yS === yT) {
      if (mS < mT) {
        this.toastWarn('Dia no seleccionable', 'No se puede seleccionar este dia');
        return false;
      }
      if (parseInt(mS, 10) > parseInt(mT, 10) + 1) {
        this.toastWarn('Dia no seleccionable', 'No se puede seleccionar este dia');
        return false;
      }
      if (parseInt(mS, 10) === parseInt(mT, 10) && parseInt(dS, 10) < parseInt(dT, 10)) {
        this.toastWarn('Dia no seleccionable', 'No se puede seleccionar este dia');
        return false;
      }
    } else if (fechaSelect > fechatoday) {
      if (parseInt(mS, 10) + 12 > parseInt(mT, 10) + 1) {
        this.toastWarn('Dia no seleccionable', 'No se puede seleccionar este dia');
        return false;
      }
    } else if (fechaSelect < fechatoday) {
      this.toastWarn('Dia no seleccionable', 'No se puede seleccionar este dia');
      return false;
    }

    for (let index = 0; index < this.diasElegidos.length; index++) {
      if (this.diasElegidos[index].dia === fechaSelect) {
        this.diasElegidos.splice(index, 1);
        for (const element2 of this.diasAgendaAnterior) {
          if (formatYmd(element2) === fechaSelect) {
            this.toastWarn('Dia eliminado', 'El dia se ha deseleccionado');
            return false;
          }
        }
        for (let index2 = 0; index2 < this.worksDate.length; index2++) {
          if (formatYmd(this.worksDate[index2]) === fechaSelect) {
            this.worksDate.splice(index2, 1);
          }
        }
        this.toastWarn('Dia eliminado', 'El dia se ha deseleccionado');
        return false;
      }
    }
    return true;
  }

  /** Legacy AgregarHorariosnuevos(). */
  async agregarHorariosNuevos(): Promise<boolean | void> {
    const listaeliminados: string[] = [];

    if (
      this.jornada1HI.Hora !== '00' ||
      this.jornada1HF.Hora !== '00' ||
      this.diasElegidos.length > 0
    ) {
      if (this.jornada1HI.Hora < this.jornada1HF.Hora) {
        for (const element of this.diasElegidos) {
          let encontrado = false;
          if (this.hdocSend.includes(element.dia)) {
            if (listaeliminados.length > 0) {
              encontrado = this.buscarDiaRepetido(listaeliminados, element.dia);
            }
            if (!encontrado) {
              this.hdocSend = await this.reemplazarDia(this.hdocSend, element.dia);
              listaeliminados.push(element.dia);
            }
          }
          if (this.jornada1HI.Hora !== '00' && this.jornada1HF.Hora !== '00') {
            const bloque =
              `${element.dia},${this.jornada1HI.Hora},${this.jornada1MI.Minuto},` +
              `${this.jornada1HF.Hora},${this.jornada1MF.Minuto}`;
            this.hdocSend = this.hdocSend === '' ? bloque : `${this.hdocSend};${bloque}`;
          }
          if (this.jornada2HI.Hora !== '00' && this.jornada2HF.Hora !== '00') {
            this.hdocSend +=
              `;${element.dia},${this.jornada2HI.Hora},${this.jornada2MI.Minuto},` +
              `${this.jornada2HF.Hora},${this.jornada2MF.Minuto}`;
          }
        }

        this.resetJornadas();
        this.diasElegidos = [];
        this.diasAgendaAnterior = [...this.worksDate];
      } else {
        this.toastWarn(
          'Posible error en horas',
          'La hora de fin de joprnada no puede ser menor a la de inicio'
        );
        return false;
      }
    } else {
      this.toastWarn(
        'Faltan datos por llenar',
        'Debe ingresar al menos un dia y la primera jornada '
      );
      return false;
    }

    this.toastSuccess('Horario encolado', 'Se han encolado los horarios a la lista');
  }

  buscarDiaRepetido(lista: string[], dia: string): boolean {
    return lista.includes(dia);
  }

  async reemplazarDia(lista: string, dia: string): Promise<string> {
    let result = '';
    for (const element of lista.split(';')) {
      if (element.includes(dia)) continue;
      result = result === '' ? element : `${result};${element}`;
    }
    return result;
  }

  /** Legacy AgregarHorariocompleto(). */
  async agregarHorarioCompleto(): Promise<boolean | void> {
    this.cargaCompleta = true;
    if (!this.horario) {
      this.toastWarn('Faltan datos por llenar', 'Debe ingresar minutos de atencion');
      this.cargaCompleta = false;
      return false;
    }
    if (this.hdocSend === '') {
      this.toastWarn('Faltan datos por llenar', 'Debe agregar al menos un dia al horario');
      this.cargaCompleta = false;
      return false;
    }

    const horarios = {
      idDoc: this.doctor?.iIdDoc,
      idSuc: this.sucursal?.iIdSuc,
      idEsp: this.especialidad?.iIdEsp,
      tipAte: parseInt(this.horario.min, 10),
      ageDias: this.diasF,
      hab: true,
      shDoc: this.hdocSend,
    };

    const resphm = await this.api.insertarHorasMedicosXFechas(horarios);
    this.cargaCompleta = false;

    if (resphm.status === true) {
      this.toastSuccess('Horario agregado', 'Se ha agregado el horario correctamente');
      await this.agregarEditar(true);
    } else {
      this.toastWarn('Error al Agregar', 'Ha ocurrido un error al agregar los datos');
      return false;
    }
  }

  /** Legacy EditarHorario(). */
  async editarHorario(): Promise<boolean | void> {
    this.cargaCompleta = true;
    const horarios: Record<string, unknown> = {
      idDoc: this.doctor?.iIdDoc,
      idSuc: this.sucursal?.iIdSuc,
      idEsp: this.especialidad?.iIdEsp,
      sFech: this.diaEditar,
      sHorarios: '',
    };

    if (this.jornada1HI.Hora !== '00' && this.jornada1HF.Hora !== '00') {
      if (this.jornada1HI.Hora < this.jornada1HF.Hora) {
        horarios['sHorarios'] =
          `${this.jornada1HI.Hora},${this.jornada1MI.Minuto},${this.jornada1HF.Hora},${this.jornada1MF.Minuto}`;
        if (this.jornada2HI.Hora !== '00' && this.jornada2HF.Hora !== '00') {
          if (this.jornada2HI.Hora < this.jornada2HF.Hora) {
            horarios['sHorarios'] +=
              `;${this.jornada2HI.Hora},${this.jornada2MI.Minuto},${this.jornada2HF.Hora},${this.jornada2MF.Minuto}`;
          } else {
            this.toastWarn(
              'Posible error en horas',
              'La hora de fin de joprnada no puede ser menor a la de inicio'
            );
            this.cargaCompleta = false;
            return false;
          }
        }
      } else {
        this.toastWarn(
          'Posible error en horas',
          'La hora de fin de joprnada no puede ser menor a la de inicio'
        );
        this.cargaCompleta = false;
        return false;
      }
    }

    const resphm = await this.api.actualizarHoras(horarios);
    this.cargaCompleta = false;

    if (resphm.status === true) {
      this.toastSuccess('Horario Editado', 'Se ha editado el horario correctamente');
      await this.agregarEditar(false);
    } else {
      this.toastWarn('Error al Editar', 'Ha ocurrido un error al editar los datos');
      return false;
    }
  }

  /** Legacy mostraronhover(). */
  mostrarOnHover(event: { year: number; month: number; day: number }): void {
    this.tooltipShow = '';
    const dia =
      `${event.year}-` +
      `${event.month + 1 < 10 ? '0' + (event.month + 1) : event.month + 1}-` +
      `${event.day < 10 ? '0' + event.day : event.day}`;
    let contjornada = 1;
    for (const element of this.listaTooltip) {
      if (element.dia === dia) {
        this.tooltipShow += `Jornada ${contjornada} ${element.jornada} `;
        contjornada++;
      }
    }
  }

  private resetJornadas(): void {
    this.jornada1HI = { Hora: '00' };
    this.jornada1MI = { Minuto: '00' };
    this.jornada1HF = { Hora: '00' };
    this.jornada1MF = { Minuto: '00' };
    this.jornada2HI = { Hora: '00' };
    this.jornada2MI = { Minuto: '00' };
    this.jornada2HF = { Hora: '00' };
    this.jornada2MF = { Minuto: '00' };
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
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
