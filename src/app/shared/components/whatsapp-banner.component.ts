import { Component, inject, OnInit, signal } from '@angular/core';
import { AppConfigService } from '../../core/config/app-config.service';

@Component({
  selector: 'app-whatsapp-banner',
  standalone: true,
  template: `
    @if (visible()) {
      <div class="whatsapp-banner">
        <strong>{{ titulo() }}</strong>
        <p>{{ mensaje() }}</p>
        <button type="button" class="close-btn" (click)="close()">×</button>
      </div>
    }
  `,
  styles: [
    `
      .whatsapp-banner {
        position: fixed;
        bottom: 1rem;
        right: 1rem;
        max-width: 320px;
        background: #2d3e50;
        color: #fff;
        padding: 1rem 2rem 1rem 1rem;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
        z-index: 1000;
      }
      .close-btn {
        position: absolute;
        top: 0.25rem;
        right: 0.5rem;
        background: none;
        border: none;
        color: #fff;
        font-size: 1.25rem;
        cursor: pointer;
      }
    `,
  ],
})
export class WhatsAppBannerComponent implements OnInit {
  private readonly config = inject(AppConfigService);
  readonly visible = signal(false);
  readonly titulo = signal('');
  readonly mensaje = signal('');

  ngOnInit(): void {
    void this.config.load().then(() => {
      const wa = this.config.whatsAppConfig;
      if (wa?.mostrar) {
        this.titulo.set(wa.titulo);
        this.mensaje.set(wa.mensaje);
        this.visible.set(true);
        setTimeout(() => this.visible.set(false), wa.duracion ?? 60000);
      }
    });
  }

  close(): void {
    this.visible.set(false);
  }
}
