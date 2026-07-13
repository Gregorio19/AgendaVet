import { Component, input } from '@angular/core';
import { DatosCita } from '../../core/models/api.models';

@Component({
  selector: 'app-appointment-summary-card',
  standalone: true,
  template: `
    <div class="summary-card">
      <h3><i class="pi pi-calendar"></i> Resumen de cita</h3>
      @if (cita(); as c) {
        <dl>
          <dt>Cliente / Mascota</dt>
          <dd>{{ c.Nombremasc }}</dd>
          <dt>Doctor</dt>
          <dd>{{ c.Doctor }}</dd>
          <dt>Sede</dt>
          <dd>{{ c.Sucursal }}</dd>
          <dt>Dirección</dt>
          <dd>{{ c.Direccion }}</dd>
          <dt>Especialidad</dt>
          <dd>{{ c.Especialidad }}</dd>
          <dt>Fecha</dt>
          <dd>{{ c.fecha }}</dd>
          <dt>Hora</dt>
          <dd>{{ c.hora }}</dd>
          @if (c.codigoCita) {
            <dt>Código cancelación</dt>
            <dd class="codigo">{{ c.codigoCita }}</dd>
          }
        </dl>
      }
    </div>
  `,
  styles: [
    `
      .summary-card {
        background: var(--color-surface-elevated);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-lg);
        padding: var(--space-lg);
        box-shadow: var(--shadow-md);
      }
      h3 {
        margin: 0 0 var(--space-md);
        font-size: var(--font-size-lg);
        color: var(--color-primary);
        display: flex;
        align-items: center;
        gap: var(--space-sm);
      }
      h3 i {
        color: var(--color-accent);
      }
      dl {
        display: grid;
        grid-template-columns: 140px 1fr;
        gap: var(--space-sm) var(--space-md);
        margin: 0;
      }
      dt {
        font-size: 0.75rem;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: var(--color-text-muted);
      }
      dd {
        margin: 0;
        font-weight: 600;
        color: var(--color-text);
      }
      dd.codigo {
        font-family: monospace;
        color: var(--color-accent);
        letter-spacing: 0.05em;
      }
    `,
  ],
})
export class AppointmentSummaryCardComponent {
  readonly cita = input<DatosCita | null>(null);
}
