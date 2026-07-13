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
      <div class="hero-actions">
        <a routerLink="/Cliente-Agenda" class="btn-primary">Agendar cita</a>
        <a routerLink="/Cancelacion" class="btn-secondary">Cancelar cita</a>
      </div>
    </div>
  `,
})
export class PrincipalComponent {}
