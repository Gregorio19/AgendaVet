import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AppConfigService } from '../core/config/app-config.service';
import { EmailSendRequest } from '../core/models/api.models';

@Injectable({ providedIn: 'root' })
export class EmailApiService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(AppConfigService);

  private headers = new HttpHeaders({
    'Content-Type': 'application/json',
    Accept: 'application/json',
  });

  async send(request: EmailSendRequest): Promise<{ ok: boolean; status: number; body?: unknown }> {
    await this.config.load();
    const url = `${this.config.emailApiBase}/api/Email/send`;
    try {
      const body = await firstValueFrom(this.http.post(url, request, { headers: this.headers }));
      return { ok: true, status: 200, body };
    } catch (err: unknown) {
      const status = (err as { status?: number })?.status ?? 0;
      return { ok: false, status };
    }
  }
}
