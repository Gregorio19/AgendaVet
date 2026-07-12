import { Component, OnInit, inject } from '@angular/core';
import { ProgressSpinner } from 'primeng/progressspinner';
import { TableModule } from 'primeng/table';
import { AgendaApiService } from '../../../api/agenda-api.service';

interface HoraMedicaLegacy {
  id?: number | string;
  nomDoc?: string;
  nomEsp?: string;
  fecha?: string;
  hIni?: string;
  hFin?: string;
  hIni2?: string;
  hFin2?: string;
  colacion?: string;
  fecVen?: string;
  [key: string]: unknown;
}

interface HoraCol {
  header: string;
  nombre: string;
}

/**
 * Página admin /Horasmedicas. Paridad con HorasMedicasComponent legacy:
 * consulta GetHorasMedicas (idSuc fijo 1, ±60 días) y fusiona jornadas del mismo día.
 */
@Component({
  selector: 'app-horas-medicas',
  standalone: true,
  imports: [TableModule, ProgressSpinner],
  templateUrl: './horas-medicas.component.html',
  styleUrl: './horas-medicas.component.scss',
})
export class HorasMedicasComponent implements OnInit {
  private readonly api = inject(AgendaApiService);

  cargaCompleta = false;
  horas: HoraMedicaLegacy[] = [];

  readonly cols: HoraCol[] = [
    { header: 'Doctor', nombre: 'nomDoc' },
    { header: 'Especiaidad', nombre: 'nomEsp' },
    { header: 'Dia', nombre: 'fecha' },
    { header: 'Hora Inicio', nombre: 'hIni' },
    { header: 'Hora salida', nombre: 'hFin' },
    { header: 'Colacion', nombre: 'colacion' },
    { header: 'Hora inicio 2', nombre: 'hIni2' },
    { header: 'Hora salida 2', nombre: 'hFin2' },
  ];

  /** Campos de filtro global (mismo orden/typos que legacy). */
  readonly globalFilterFields = [
    'nomDoc',
    'nomEsp',
    'fecha',
    'hIni',
    'hFin',
    'fecVen',
    'hIni2',
    'hIni',
    'colacion',
  ];

  ngOnInit(): void {
    void this.getHoras();
  }

  /** Legacy GetHoras(). */
  async getHoras(): Promise<void> {
    const getSuc = {
      idSuc: 1,
      fecIni: `${this.formatDateOffset(-60)}T23:31:12.394Z`,
      fecFin: `${this.formatDateOffset(60)}T23:31:12.394Z`,
    };

    this.cargaCompleta = true;
    const respuesta = await this.api.getHorasMedicas(getSuc);

    if (respuesta.status) {
      this.horas = ((respuesta.data as HoraMedicaLegacy[] | undefined) ?? []).slice();
      this.mergeJornadasMismoDia();
    }

    this.cargaCompleta = false;
  }

  /**
   * Si dos filas consecutivas comparten doctor, especialidad y fecha,
   * la segunda jornada se fusiona en hIni2/hFin2 y se calcula colacion.
   */
  private mergeJornadasMismoDia(): void {
    for (let index = 0; index < this.horas.length; index++) {
      const horas1 = this.horas[index];
      const horas2 = this.horas[index + 1];
      if (!horas2) continue;

      if (
        horas1.nomDoc === horas2.nomDoc &&
        horas1.nomEsp === horas2.nomEsp &&
        horas1.fecha === horas2.fecha
      ) {
        horas1.hIni2 = horas2.hIni;
        horas1.hFin2 = horas2.hFin;
        horas1.colacion = `${horas1.hFin} -> ${horas1.hIni2}`;
        this.horas.splice(index + 1, 1);
      }
    }
  }

  /** Equivalente a moment().add(days, 'days').format('YYYY-MM-DD'). */
  private formatDateOffset(days: number): string {
    const d = new Date();
    d.setDate(d.getDate() + days);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
}
