import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Button } from 'primeng/button';
import { SessionStore } from '../../../core/stores/session.store';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, Button],
  template: `
    <div class="dashboard">
      <h2>Panel de administración</h2>
      <p>Bienvenido, {{ session.nombre() || session.usuario() }}</p>
      <div class="grid">
        @for (item of menu; track item.path) {
          <a [routerLink]="item.path" class="card">{{ item.label }}</a>
        }
      </div>
      <p-button label="Cerrar sesión" severity="secondary" (onClick)="logout()" />
    </div>
  `,
  styles: [
    `
      .dashboard {
        max-width: 900px;
        margin: 0 auto;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
        gap: 1rem;
        margin: 1.5rem 0;
      }
      .card {
        background: #fff;
        padding: 1.25rem;
        border-radius: 8px;
        text-align: center;
        text-decoration: none;
        color: #2d3e50;
        font-weight: 600;
        border: 1px solid #2d3e50;
      }
    `,
  ],
})
export class DashboardComponent {
  readonly session = inject(SessionStore);
  private readonly router = inject(Router);

  menu = [
    { path: '/Sucursal', label: 'Sucursales' },
    { path: '/Doctor', label: 'Doctores' },
    { path: '/Especilidad', label: 'Especialidades' },
    { path: '/Raza', label: 'Razas' },
    { path: '/TipoMascota', label: 'Tipos mascota' },
    { path: '/HorarioDoctor', label: 'Horario doctor' },
    { path: '/Horasmedicas', label: 'Horas médicas' },
    { path: '/EditCliente', label: 'Editar cliente' },
    { path: '/AdmCita', label: 'Admin citas' },
    { path: '/CitaRotatoria', label: 'Cita rotatoria' },
    { path: '/FichaTenica', label: 'Ficha clínica' },
    { path: '/TraerFichaTenica', label: 'Traer ficha' },
    { path: '/LoginD', label: 'Login doctor' },
  ];

  logout(): void {
    this.session.clear();
    void this.router.navigate(['/Login']);
  }
}
