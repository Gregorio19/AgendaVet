import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TimeoutComponent } from '../../../shared/components/timeout.component';

@Component({
  selector: 'app-principal',
  standalone: true,
  imports: [RouterLink, TimeoutComponent],
  template: `
    <app-timeout />
    <div class="hero">
      <img src="assets/images/SoftPetT.svg" alt="Agenda" class="hero-logo" />
      <h1>Agenda Veterinaria</h1>
      <p>Reserva tu hora en Clínica Veterinaria Oeste</p>
      <a routerLink="/Cliente-Agenda" class="btn-primary">Agendar cita</a>
      <a routerLink="/Cancelacion" class="btn-secondary">Cancelar cita</a>
    </div>
  `,
  styles: [
    `
      .hero {
        text-align: center;
        padding: 3rem 1rem;
      }
      .hero-logo {
        max-width: 280px;
        margin-bottom: 1rem;
      }
      h1 {
        color: #2d3e50;
      }
      .btn-primary,
      .btn-secondary {
        display: inline-block;
        margin: 0.5rem;
        padding: 0.75rem 1.5rem;
        border-radius: 4px;
        text-decoration: none;
        font-weight: 600;
      }
      .btn-primary {
        background: #2d3e50;
        color: #fff;
      }
      .btn-secondary {
        background: #fff;
        color: #2d3e50;
        border: 1px solid #2d3e50;
      }
    `,
  ],
})
export class PrincipalComponent {}
