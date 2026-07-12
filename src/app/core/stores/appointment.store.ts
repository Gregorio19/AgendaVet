import { Injectable, signal } from '@angular/core';
import { DatosCita } from '../models/api.models';

const STORAGE_KEY = 'DatosCita';

@Injectable({ providedIn: 'root' })
export class AppointmentStore {
  private readonly citaSignal = signal<DatosCita | null>(this.readFromStorage());

  readonly cita = this.citaSignal.asReadonly();

  setCita(cita: DatosCita): void {
    this.citaSignal.set(cita);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cita));
  }

  clear(): void {
    this.citaSignal.set(null);
    localStorage.removeItem(STORAGE_KEY);
  }

  private readFromStorage(): DatosCita | null {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as DatosCita;
    } catch {
      return null;
    }
  }
}
