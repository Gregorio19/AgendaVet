import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TimeoutComponent } from '../../../shared/components/timeout.component';
import { SessionStore } from '../../../core/stores/session.store';
import { AppointmentStore } from '../../../core/stores/appointment.store';
import { EmailApiService } from '../../../api/email-api.service';
import { AppConfigService } from '../../../core/config/app-config.service';
import { AppointmentEmailBuilder } from '../../../api/appointment-email.builder';
import { DatosCita } from '../../../core/models/api.models';

/**
 * Página pública /Resumen. Paridad con ResumenCitaComponent legacy:
 * muestra la ficha de confirmación (logo, datos de cita, contacto) y envía
 * el correo Brevo tras 1 s con el mismo HTML que el legacy.
 */
@Component({
  selector: 'app-resumen-cita',
  standalone: true,
  imports: [RouterLink, TimeoutComponent],
  templateUrl: './resumen-cita.component.html',
  styleUrl: './resumen-cita.component.scss',
})
export class ResumenCitaComponent implements OnInit {
  private readonly session = inject(SessionStore);
  private readonly appointmentStore = inject(AppointmentStore);
  private readonly emailApi = inject(EmailApiService);
  private readonly config = inject(AppConfigService);
  private readonly router = inject(Router);

  cita: DatosCita | null = null;
  nombreCliente = '';

  ngOnInit(): void {
    this.session.setSession({ tipou: 3 });
    const cliente = this.session.cliente();
    this.cita = this.appointmentStore.cita();

    if (!this.cita) {
      void this.router.navigate(['/Principal']);
      return;
    }

    // Legacy usa cliente.nombre; el flujo de Cliente-Agenda persiste nom y nombre
    this.nombreCliente = String(
      cliente?.nombre ?? cliente?.['nom'] ?? cliente?.['nomCli'] ?? ''
    );

    void this.enviarCorreo();
  }

  /** Legacy enviarcorreo(): delay 1000 ms y luego POST a Email API. */
  private async enviarCorreo(): Promise<void> {
    await this.delay(1000);
    const cliente = this.session.cliente();
    const cita = this.appointmentStore.cita();
    const mail = String(cliente?.mail ?? cliente?.['mail'] ?? '');
    if (!mail || !cita) return;

    await this.config.load();
    const payload = AppointmentEmailBuilder.buildResumen(
      cliente ?? { mail },
      cita,
      this.config.cancelacionUrl
    );
    await this.emailApi.send(payload);
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
