import { Injectable, inject } from '@angular/core';
import { AgendaApiService } from './agenda-api.service';
import { AppConfigService } from '../core/config/app-config.service';

export interface LatLngResult {
  lat?: number;
  lng?: number;
  status?: boolean;
  data?: { lat?: number; lng?: number };
}

@Injectable({ providedIn: 'root' })
export class MapsService {
  private readonly agendaApi = inject(AgendaApiService);
  private readonly config = inject(AppConfigService);

  async geocodeAddress(address: string): Promise<LatLngResult> {
    const resp = await this.agendaApi.obtenerLatLng(address);
    return resp as LatLngResult;
  }

  get apiKey(): string {
    return this.config.mapsApiKey;
  }
}
