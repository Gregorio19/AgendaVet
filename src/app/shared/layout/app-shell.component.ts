import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { Toast } from 'primeng/toast';
import { WhatsAppBannerComponent } from '../components/whatsapp-banner.component';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, Toast, WhatsAppBannerComponent],
  template: `
    <p-toast position="top-right" />
    <header class="app-header">
      <img src="assets/images/SoftPet.svg" alt="Agenda Veterinaria" class="logo" />
      <nav>
        <a routerLink="/Principal">Inicio</a>
        <a routerLink="/Login">Admin</a>
      </nav>
    </header>
    <main class="app-main">
      <router-outlet />
    </main>
    <app-whatsapp-banner />
  `,
  styles: [
    `
      .app-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0.75rem 1.5rem;
        background: #2d3e50;
        color: #fff;
      }
      .logo {
        height: 40px;
      }
      nav a {
        color: #ecf3fd;
        margin-left: 1rem;
        text-decoration: none;
      }
      .app-main {
        min-height: calc(100vh - 64px);
        padding: 1rem;
        background: #ecf3fd;
      }
    `,
  ],
})
export class AppShellComponent {}
