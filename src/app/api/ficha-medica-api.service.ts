import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AppConfigService } from '../core/config/app-config.service';
import { ApiResponse } from '../core/models/api.models';

@Injectable({ providedIn: 'root' })
export class FichaMedicaApiService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(AppConfigService);

  private headers = new HttpHeaders({
    'Content-Type': 'application/json',
    Accept: 'application/json',
  });

  private async base(): Promise<string> {
    await this.config.load();
    return this.config.apiBase;
  }

  private post<T>(path: string, body: unknown): Promise<T> {
    return this.base().then((api) =>
      firstValueFrom(this.http.post<T>(`${api}${path}`, body, { headers: this.headers }))
    );
  }

  administracionSectores(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/AdministracionSectores', req);
  }

  administracionMedicamentos(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/AdministracionMedicamentos', req);
  }

  insertarFichaMedica(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/InsertarFichaMedica', req);
  }

  obtenerDatosCitaFicha(req: Record<string, unknown>) {
    return this.post<ApiResponse>('/obtenerDatosCitaFicha', req);
  }
}
