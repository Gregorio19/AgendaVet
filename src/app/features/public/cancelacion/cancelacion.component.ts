import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { Toast } from 'primeng/toast';
import { AgendaApiService } from '../../../api/agenda-api.service';
import { TimeoutComponent } from '../../../shared/components/timeout.component';
import { formatRut, normalizeRutForApi } from '../../../shared/utils/rut.util';

/**
 * Página pública /Cancelacion. Paridad con CancelacionComponent legacy:
 * RUT con autoformato, código de cancelación y POST updateCitas acc 'A'.
 */
@Component({
  selector: 'app-cancelacion',
  standalone: true,
  imports: [FormsModule, Toast, TimeoutComponent],
  providers: [MessageService],
  templateUrl: './cancelacion.component.html',
  styleUrl: './cancelacion.component.scss',
})
export class CancelacionComponent {
  private readonly api = inject(AgendaApiService);
  private readonly messageService = inject(MessageService);

  rutPaciente = '';
  codigoCancelacion = '';
  rutErrorText = '';

  /** Legacy formateaRutinpunt(): formatea tras 50 ms si length > 2. */
  formateaRutInput(): void {
    setTimeout(() => {
      if (this.rutPaciente.length > 2) {
        this.rutPaciente = formatRut(this.rutPaciente);
      }
    }, 50);
  }

  /** Legacy CancelaCita(): ActCita → updateCitas con acc 'A'. */
  async cancelaCita(): Promise<void> {
    const rutCli = normalizeRutForApi(this.rutPaciente);
    let resp: { status?: boolean };
    try {
      resp = await this.api.cancelarCitaLegacy({
        acc: 'A',
        idcita: 0,
        estado: 0,
        camDatCli: true,
        numBon: 0,
        rutCli,
        codAge: this.codigoCancelacion,
      });
    } catch {
      resp = { status: false };
    }

    this.messageService.clear();
    if (resp.status) {
      this.messageService.add({
        key: 'tc',
        severity: 'success',
        summary: 'Cancelacion Correcta',
        detail: 'Su cita se ha cancelado correctamente',
      });
    } else {
      this.messageService.add({
        key: 'tc',
        severity: 'warn',
        summary: 'Cancelacion Erronea',
        detail: 'EL RUT o Codigo de cancelacion no son correctos',
      });
    }
  }
}
