import { Injectable, signal, computed } from '@angular/core';
import { ClienteData } from '../models/api.models';

const STORAGE_KEYS = {
  tipou: 'tipou',
  usuario: 'usuario',
  nombre: 'nombreUsuario',
  idUsuario: 'idUsuario',
  cliente: 'Cliente',
} as const;

@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly tipouSignal = signal<number>(this.readNumber(STORAGE_KEYS.tipou, 0));
  private readonly usuarioSignal = signal<string>(localStorage.getItem(STORAGE_KEYS.usuario) ?? '');
  private readonly nombreSignal = signal<string>(localStorage.getItem(STORAGE_KEYS.nombre) ?? '');
  private readonly idUsuarioSignal = signal<number>(this.readNumber(STORAGE_KEYS.idUsuario, 0));
  private readonly clienteSignal = signal<ClienteData | null>(this.readJson<ClienteData>(STORAGE_KEYS.cliente));

  readonly tipou = this.tipouSignal.asReadonly();
  readonly usuario = this.usuarioSignal.asReadonly();
  readonly nombre = this.nombreSignal.asReadonly();
  readonly idUsuario = this.idUsuarioSignal.asReadonly();
  readonly cliente = this.clienteSignal.asReadonly();

  readonly isAdmin = computed(() => [1, 2].includes(this.tipouSignal()));
  readonly isDoctor = computed(() => this.tipouSignal() === 4);
  readonly isCliente = computed(() => this.tipouSignal() === 3);

  setSession(data: { tipou: number; usuario?: string; nombre?: string; id?: number }): void {
    this.tipouSignal.set(data.tipou);
    localStorage.setItem(STORAGE_KEYS.tipou, String(data.tipou));
    if (data.usuario !== undefined) {
      this.usuarioSignal.set(data.usuario);
      localStorage.setItem(STORAGE_KEYS.usuario, data.usuario);
    }
    if (data.nombre !== undefined) {
      this.nombreSignal.set(data.nombre);
      localStorage.setItem(STORAGE_KEYS.nombre, data.nombre);
    }
    if (data.id !== undefined) {
      this.idUsuarioSignal.set(data.id);
      localStorage.setItem(STORAGE_KEYS.idUsuario, String(data.id));
    }
  }

  setCliente(cliente: ClienteData): void {
    this.clienteSignal.set(cliente);
    localStorage.setItem(STORAGE_KEYS.cliente, JSON.stringify(cliente));
    this.tipouSignal.set(3);
    localStorage.setItem(STORAGE_KEYS.tipou, '3');
  }

  /** Actualiza campos puntuales del Cliente persistido (p.ej. IdMasc tras crear la mascota). */
  mergeCliente(partial: Partial<ClienteData>): void {
    const actual = this.clienteSignal() ?? {};
    this.setCliente({ ...actual, ...partial });
  }

  clear(): void {
    Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
    this.tipouSignal.set(0);
    this.usuarioSignal.set('');
    this.nombreSignal.set('');
    this.idUsuarioSignal.set(0);
    this.clienteSignal.set(null);
  }

  private readNumber(key: string, fallback: number): number {
    const v = localStorage.getItem(key);
    return v ? Number(v) : fallback;
  }

  private readJson<T>(key: string): T | null {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }
}
