import { Routes } from '@angular/router';
import { adminGuard, authGuard, doctorGuard } from './core/guards/auth.guard';
import { AppShellComponent } from './shared/layout/app-shell.component';

export const routes: Routes = [
  {
    path: '',
    component: AppShellComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'Principal' },
      {
        path: 'Principal',
        loadComponent: () =>
          import('./features/public/principal/principal.component').then((m) => m.PrincipalComponent),
      },
      {
        path: 'Cliente-Agenda',
        loadComponent: () =>
          import('./features/public/datos-cliente/datos-cliente.component').then(
            (m) => m.DatosClienteComponent
          ),
      },
      {
        path: 'Agendar',
        loadComponent: () =>
          import('./features/public/datos-agenda/datos-agenda.component').then((m) => m.DatosAgendaComponent),
      },
      {
        path: 'Resumen',
        loadComponent: () =>
          import('./features/public/resumen-cita/resumen-cita.component').then((m) => m.ResumenCitaComponent),
      },
      {
        path: 'Cancelacion',
        loadComponent: () =>
          import('./features/public/cancelacion/cancelacion.component').then((m) => m.CancelacionComponent),
      },
      {
        path: 'Login',
        loadComponent: () => import('./features/admin/login/login.component').then((m) => m.LoginComponent),
      },
      {
        path: 'LoginD',
        loadComponent: () => import('./features/admin/login-d/login-d.component').then((m) => m.LoginDComponent),
      },
      {
        path: 'DashBoard',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/admin/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'Sucursal',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/admin/sucursal/sucursal.component').then((m) => m.SucursalComponent),
      },
      {
        path: 'Doctor',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/admin/doctor/doctor.component').then((m) => m.DoctorComponent),
      },
      {
        path: 'Especilidad',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/admin/especialidad/especialidad.component').then((m) => m.EspecialidadComponent),
      },
      {
        path: 'Raza',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/admin/raza/raza.component').then((m) => m.RazaComponent),
      },
      {
        path: 'TipoMascota',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/admin/tipo-mascota/tipo-mascota.component').then((m) => m.TipoMascotaComponent),
      },
      {
        path: 'HorarioDoctor',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/admin/horario-doctor/horario-doctor.component').then((m) => m.HorarioDoctorComponent),
      },
      {
        path: 'Horasmedicas',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/admin/horas-medicas/horas-medicas.component').then((m) => m.HorasMedicasComponent),
      },
      {
        path: 'EditCliente',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/admin/edit-cliente/edit-cliente.component').then((m) => m.EditClienteComponent),
      },
      {
        path: 'AdmCita',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/appointments/adm-cita/adm-cita.component').then((m) => m.AdmCitaComponent),
      },
      {
        path: 'CitaRotatoria',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/appointments/cita-rotatoria/cita-rotatoria.component').then(
            (m) => m.CitaRotatoriaComponent
          ),
      },
      {
        path: 'FichaTenica',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/clinical/crear-ficha/crear-ficha.component').then((m) => m.CrearFichaComponent),
      },
      {
        path: 'TraerFichaTenica',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/clinical/traer-ficha/traer-ficha.component').then((m) => m.TraerFichaComponent),
      },
      {
        path: 'CitaFicha',
        canActivate: [doctorGuard],
        loadComponent: () =>
          import('./features/clinical/obtener-cita-ficha/obtener-cita-ficha.component').then(
            (m) => m.ObtenerCitaFichaComponent
          ),
      },
      {
        path: 'PacienteComponent',
        loadComponent: () =>
          import('./features/video/paciente/paciente.component').then((m) => m.PacienteComponent),
      },
      { path: '**', redirectTo: 'Principal' },
    ],
  },
];
