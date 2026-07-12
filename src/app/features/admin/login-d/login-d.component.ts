import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MessageService } from 'primeng/api';
import { Toast } from 'primeng/toast';
import { AgendaApiService } from '../../../api/agenda-api.service';
import { SessionStore } from '../../../core/stores/session.store';
import { formatRut, normalizeRutForApi } from '../../../shared/utils/rut.util';

interface LoginDoctorResponse {
  status?: boolean;
  code?: number;
  out?: string | number;
  message?: string;
}

/**
 * Página /LoginD. Paridad con LoginDComponent legacy:
 * RUT formateado, GetCredencialesDoc, iddoclog y tipou=4.
 */
@Component({
  selector: 'app-login-d',
  standalone: true,
  imports: [FormsModule, RouterLink, Toast],
  providers: [MessageService],
  templateUrl: './login-d.component.html',
  styleUrl: './login-d.component.scss',
})
export class LoginDComponent {
  private readonly api = inject(AgendaApiService);
  private readonly session = inject(SessionStore);
  private readonly messages = inject(MessageService);
  private readonly router = inject(Router);

  readonly loading = signal(false);

  usuario = '';
  contrasena = '';

  onRutBlur(): void {
    if (this.usuario.trim()) {
      this.usuario = formatRut(this.usuario);
    }
  }

  async ingresar(): Promise<void> {
    if (!this.usuario.trim() || !this.contrasena) {
      this.toast('warn', 'Datos invalidos', 'Usuario o contraseña Invalidos');
      return;
    }

    this.loading.set(true);
    try {
      const sRut = normalizeRutForApi(this.usuario);
      const resp = (await this.api.loginDoctor({
        sRut,
        sPass: this.contrasena,
      })) as LoginDoctorResponse;

      if (resp.status === true && resp.code === 200 && resp.out != null) {
        localStorage.setItem('iddoclog', String(resp.out));
        localStorage.setItem('tipou', JSON.stringify(4));
        this.session.setSession({
          tipou: 4,
          usuario: this.usuario,
        });
        await this.router.navigate(['/CitaFicha']);
        return;
      }

      this.toast('warn', 'Datos invalidos', 'Usuario o contraseña Invalidos');
    } catch {
      this.toast('warn', 'Datos invalidos', 'Usuario o contraseña Invalidos');
    } finally {
      this.loading.set(false);
    }
  }

  private toast(severity: 'success' | 'info' | 'warn' | 'error', summary: string, detail: string): void {
    this.messages.clear();
    this.messages.add({ key: 'tc', severity, summary, detail });
  }
}
