import { Component, input } from '@angular/core';
import { DatosCita } from '../../core/models/api.models';

@Component({
  selector: 'app-appointment-summary-card',
  standalone: true,
  template: `
    <div class="summary-card">
      <h3>Resumen de cita</h3>
      @if (cita(); as c) {
        <dl>
          <dt>Cliente / Mascota</dt><dd>{{ c.Nombremasc }}</dd>
          <dt>Doctor</dt><dd>{{ c.Doctor }}</dd>
          <dt>Sede</dt><dd>{{ c.Sucursal }}</dd>
          <dt>Dirección</dt><dd>{{ c.Direccion }}</dd>
          <dt>Especialidad</dt><dd>{{ c.Especialidad }}</dd>
          <dt>Fecha</dt><dd>{{ c.fecha }}</dd>
          <dt>Hora</dt><dd>{{ c.hora }}</dd>
          @if (c.codigoCita) {
            <dt>Código cancelación</dt><dd>{{ c.codigoCita }}</dd>
          }
        </dl>
      }
    </div>
  `,
  styles: [
    `
      .summary-card {
        background: #ecf3fd;
        border: 1px solid #2d3e50;
        border-radius: 8px;
        padding: 1.5rem;
      }
      dl {
        display: grid;
        grid-template-columns: 140px 1fr;
        gap: 0.5rem 1rem;
        margin: 0;
      }
      dt {
        font-size: 0.75rem;
        text-transform: uppercase;
        color: #667f7f;
      }
      dd {
        margin: 0;
        font-weight: 600;
        color: #2d3e50;
      }
    `,
  ],
})
export class AppointmentSummaryCardComponent {
  readonly cita = input<DatosCita | null>(null);
}
