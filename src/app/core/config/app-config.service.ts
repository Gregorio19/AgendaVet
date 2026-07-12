import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AppConfig } from '../models/app-config.model';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AppConfigService {
  private readonly http = inject(HttpClient);
  private readonly configSignal = signal<AppConfig | null>(null);
  private loadPromise: Promise<AppConfig> | null = null;

  readonly config = this.configSignal.asReadonly();

  load(): Promise<AppConfig> {
    if (this.configSignal()) {
      return Promise.resolve(this.configSignal()!);
    }
    if (!this.loadPromise) {
      this.loadPromise = firstValueFrom(
        this.http.get<AppConfig>(environment.configPath)
      ).then((cfg) => {
        this.configSignal.set(cfg);
        return cfg;
      });
    }
    return this.loadPromise;
  }

  get apiBase(): string {
    return this.configSignal()?.Api_base ?? '';
  }

  get imageBase(): string {
    return this.configSignal()?.Url_Imagen ?? '';
  }

  get emailApiBase(): string {
    return this.configSignal()?.EmailApi_base ?? 'https://emailapi.agendaveterinaria.cl';
  }

  get cancelacionUrl(): string {
    return this.configSignal()?.Links?.cancelacion ?? 'https://www.agenda.vetoeste.cl/Cancelacion';
  }

  get mapsApiKey(): string {
    return this.configSignal()?.Maps?.apiKey ?? '';
  }

  get whatsAppConfig() {
    return this.configSignal()?.Mensaje_WhatsApp;
  }
}
