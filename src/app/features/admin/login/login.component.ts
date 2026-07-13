import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MessageService } from 'primeng/api';
import { Toast } from 'primeng/toast';
import { AgendaApiService } from '../../../api/agenda-api.service';
import { SessionStore } from '../../../core/stores/session.store';

/**
 * Página /Login. Paridad con LoginComponent legacy:
 * POST /Listar/login { usu, pass }, tipou según idusu, navega a /DashBoard.
 */
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, Toast, RouterLink],
  providers: [MessageService],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  private readonly api = inject(AgendaApiService);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  private readonly messageService = inject(MessageService);

  usuario = '';
  contrasena = '';

  /** Legacy logueaer() → TraerUsuarios() → Logear(). */
  async loguear(): Promise<void> {
    const resp = await this.api.login({
      usu: this.usuario,
      pass: this.contrasena,
    });

    if (resp.status === true) {
      const tipou = resp.idusu === 1 ? 1 : 2;
      this.session.setSession({ tipou, usuario: this.usuario, id: resp.idusu });
      await this.router.navigate(['/DashBoard']);
      return;
    }

    this.messageService.clear();
    this.messageService.add({
      key: 'tc',
      severity: 'warn',
      summary: 'Datos invalidos',
      detail: 'Usuario o contraseña Invalidos',
    });
  }
}
