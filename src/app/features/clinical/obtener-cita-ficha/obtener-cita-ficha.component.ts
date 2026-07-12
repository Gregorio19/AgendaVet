import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { InputText } from 'primeng/inputtext';
import { Button } from 'primeng/button';
import { FichaMedicaApiService } from '../../../api/ficha-medica-api.service';
import { ToastService } from '../../../shared/services/toast.service';

@Component({
  selector: 'app-obtener-cita-ficha',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, InputText, Button],
  template: `
    <div class="crud-page">
      <h2>Obtener cita para ficha</h2>
      <form [formGroup]="form" (ngSubmit)="buscar()">
        <input pInputText formControlName="codAge" placeholder="Código cita" />
        <p-button type="submit" label="Buscar cita" />
      </form>
      @if (cita()) {
        <div class="cita-info">
          <p>Cita encontrada. Puede crear ficha o iniciar videollamada.</p>
          <p-button label="Crear ficha" (onClick)="irFicha()" />
          <p-button label="Videollamada" (onClick)="irVideo()" severity="help" />
        </div>
      }
      <a routerLink="/DashBoard">Volver</a>
    </div>
  `,
  styles: ['.crud-page { max-width: 480px; margin: 0 auto; } .cita-info { background: #fff; padding: 1rem; margin: 1rem 0; border-radius: 4px; }'],
})
export class ObtenerCitaFichaComponent {
  private readonly fb = inject(FormBuilder);
  private readonly fichaApi = inject(FichaMedicaApiService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  readonly cita = signal<Record<string, unknown> | null>(null);
  form = this.fb.nonNullable.group({ codAge: ['', Validators.required] });

  async buscar(): Promise<void> {
    const resp = await this.fichaApi.obtenerDatosCitaFicha({ codAge: this.form.value.codAge });
    const data = (resp as { data?: Record<string, unknown> }).data;
    if (data) {
      this.cita.set(data);
      sessionStorage.setItem('citaFicha', JSON.stringify(data));
    } else {
      this.toast.warn('Cita no encontrada');
    }
  }

  irFicha(): void {
    void this.router.navigate(['/FichaTenica'], { queryParams: { codAge: this.form.value.codAge } });
  }

  irVideo(): void {
    void this.router.navigate(['/PacienteComponent'], { queryParams: { room: this.form.value.codAge } });
  }
}
