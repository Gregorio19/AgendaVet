import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Button } from 'primeng/button';
import { SessionStore } from '../../../core/stores/session.store';

interface MenuGroup {
  title: string;
  items: { path: string; label: string; icon: string }[];
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, Button],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {
  readonly session = inject(SessionStore);
  private readonly router = inject(Router);

  readonly groups: MenuGroup[] = [
    {
      title: 'Catálogos',
      items: [
        { path: '/Sucursal', label: 'Sucursales', icon: 'pi pi-building' },
        { path: '/Doctor', label: 'Doctores', icon: 'pi pi-user' },
        { path: '/Especilidad', label: 'Especialidades', icon: 'pi pi-heart' },
        { path: '/Raza', label: 'Razas', icon: 'pi pi-tag' },
        { path: '/TipoMascota', label: 'Tipos mascota', icon: 'pi pi-star' },
      ],
    },
    {
      title: 'Citas y horarios',
      items: [
        { path: '/HorarioDoctor', label: 'Horario doctor', icon: 'pi pi-calendar' },
        { path: '/Horasmedicas', label: 'Horas médicas', icon: 'pi pi-clock' },
        { path: '/EditCliente', label: 'Editar cliente', icon: 'pi pi-pencil' },
        { path: '/AdmCita', label: 'Admin citas', icon: 'pi pi-list' },
        { path: '/CitaRotatoria', label: 'Cita rotatoria', icon: 'pi pi-refresh' },
      ],
    },
    {
      title: 'Clínica',
      items: [
        { path: '/FichaTenica', label: 'Ficha clínica', icon: 'pi pi-file' },
        { path: '/TraerFichaTenica', label: 'Consultar ficha', icon: 'pi pi-search' },
        { path: '/LoginD', label: 'Login doctor', icon: 'pi pi-sign-in' },
      ],
    },
  ];

  logout(): void {
    this.session.clear();
    void this.router.navigate(['/Login']);
  }
}
