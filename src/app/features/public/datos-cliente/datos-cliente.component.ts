import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Select } from 'primeng/select';
import { DatePicker } from 'primeng/datepicker';
import { ProgressSpinner } from 'primeng/progressspinner';
import { AgendaApiService } from '../../../api/agenda-api.service';
import { SessionStore } from '../../../core/stores/session.store';
import { ToastService } from '../../../shared/services/toast.service';
import { TimeoutComponent } from '../../../shared/components/timeout.component';
import { formatRut, isValidRut, normalizeRutForApi, stripRut } from '../../../shared/utils/rut.util';
import {
  AgregarClienteRequest,
  ClienteSesionLegacy,
  MascotaLegacy,
  RazaLegacy,
  TipoMascotaLegacy,
} from '../../../core/models/api.models';

interface TamanoMascota {
  iDTama: number;
  sNomRaza: string;
  cTama: string;
}

const NUEVA_MASCOTA = 'Agregar una nueva mascota';

/**
 * Página pública /Cliente-Agenda. Paridad con el DatosClienteComponent legacy:
 * formateo de RUT al escribir, búsqueda del cliente al salir del campo (blur),
 * catálogos de tipo/raza al entrar y flujo AgregarCliente + Crear/Actualizar
 * mascota antes de navegar a /Agendar.
 */
@Component({
  selector: 'app-datos-cliente',
  standalone: true,
  imports: [FormsModule, Select, DatePicker, ProgressSpinner, TimeoutComponent],
  templateUrl: './datos-cliente.component.html',
  styleUrl: './datos-cliente.component.scss',
})
export class DatosClienteComponent implements OnInit {
  private readonly api = inject(AgendaApiService);
  private readonly session = inject(SessionStore);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  /** true cuando se usa desde el dashboard admin para editar clientes */
  @Input() canedit = false;

  readonly cargaCompleta = signal(false);
  readonly hoy = new Date();

  // Datos del cliente (mismos defaults del legacy)
  rut = '';
  nombre = '';
  correo = '';
  numTel = '';
  direccion = 'Aeropuerto 7500';
  fechaN: Date | null = new Date();
  sexo = 'Masculino';
  titular = false;

  // Mensajes de error por campo
  rutValidoText = '';
  nombreValidoText = '';
  telefonoValidoText = '';
  emailValidoText = '';

  // Estado del flujo
  rutValido = false;
  clienteAntiguo = false;
  cambioDatos = false;
  mascotaEncontrada = false;
  private idDueno = 0;

  // Catálogos
  tipos: TipoMascotaLegacy[] = [];
  razas: RazaLegacy[] = [];
  private todasLasRazas: RazaLegacy[] = [];
  readonly tamanos: TamanoMascota[] = [
    { iDTama: 1, sNomRaza: 'Pequeño', cTama: 'P' },
    { iDTama: 2, sNomRaza: 'Mediano', cTama: 'M' },
    { iDTama: 3, sNomRaza: 'Grande', cTama: 'L' },
    { iDTama: 4, sNomRaza: 'Extra Grande', cTama: 'X' },
  ];

  // Datos de la mascota
  mascotas: MascotaLegacy[] = [];
  mascotaSelect: MascotaLegacy | null = null;
  nombreMascota = '';
  colorMasc = 'No Aplica';
  fechaNMascota: Date | null = null;
  tipoMas: TipoMascotaLegacy | null = null;
  razaMasc: RazaLegacy | null = null;
  tamaMasc: TamanoMascota = this.tamanos[0];

  async ngOnInit(): Promise<void> {
    if (!this.canedit) {
      this.session.setSession({ tipou: 3 });
    }
    this.cargaCompleta.set(true);
    try {
      const [tiposResp, razasResp] = await Promise.all([
        this.api.getDatosByAcc('T'),
        this.api.getDatosByAcc('R'),
      ]);
      if (tiposResp.status && tiposResp.dataTMa) {
        this.tipos = tiposResp.dataTMa;
        this.tipoMas = this.tipos[0] ?? null;
      }
      if (razasResp.status && razasResp.dataRaz) {
        this.todasLasRazas = razasResp.dataRaz;
        this.razas = razasResp.dataRaz;
        this.razaMasc = this.razas[0] ?? null;
      }
    } catch {
      this.toast.error('Error al cargar catálogos');
    } finally {
      this.cargaCompleta.set(false);
    }
  }

  /** Legacy formateaRutinpunt(): formatea con puntos y guión mientras se escribe. */
  formateaRutInput(): void {
    setTimeout(() => {
      if (this.rut.length > 2) {
        this.rut = formatRut(this.rut);
      }
    }, 50);
  }

  /** Legacy CompararCliente(): al blur del RUT busca el cliente y sus mascotas. */
  async compararCliente(): Promise<void> {
    if (stripRut(this.rut).length < 2) {
      return;
    }
    this.cargaCompleta.set(true);
    try {
      const nrut = normalizeRutForApi(this.rut);
      const cliente = await this.api.traerClientePorRut(nrut);

      if (cliente.status === true) {
        this.clienteAntiguo = true;
        this.idDueno = Number(cliente.idCli ?? 0);
        this.nombre = cliente.nomCli ?? '';
        this.correo = cliente.correo ?? '';
        this.fechaN = cliente.fechNac ? new Date(String(cliente.fechNac)) : new Date();
        this.numTel = cliente.numTele ?? '';
        this.direccion = cliente.direccion || 'Aeropuerto 7500';
        this.titular = cliente.btit !== true;
        this.sexo = cliente.sexo === 'F' ? 'Femenino' : 'Masculino';
        this.rutValido = true;
        this.rutValidoText = '';
        this.rut = formatRut(this.rut);
        await this.cargarMascotasCliente(nrut);
      } else {
        // Cliente nuevo: validar RUT y limpiar datos
        this.clienteAntiguo = false;
        this.cambioDatos = false;
        this.mascotaSelect = { iIdMascota: 0, sNomMascota: NUEVA_MASCOTA, iIdRaza: 0, sColor: '', 'sTamaño': '', dFechNac: null };
        this.rutValido = isValidRut(nrut);
        if (!this.rutValido) {
          this.rutValidoText = 'El Rut ingresado es invalido';
        } else {
          this.rut = formatRut(this.rut);
          this.rutValidoText = '';
        }
        this.vaciarMascota();
        this.vaciarPaciente();
      }
    } catch {
      this.toast.error('Error al consultar el cliente');
    } finally {
      this.cargaCompleta.set(false);
    }
  }

  private async cargarMascotasCliente(rutCli: string): Promise<void> {
    const resp = await this.api.getMascotasPorRut(rutCli);
    if (resp.status && resp.data && resp.data.length > 0) {
      this.mascotaEncontrada = true;
      this.mascotas = [
        ...resp.data,
        { iIdMascota: 99, sNomMascota: NUEVA_MASCOTA, iIdRaza: 9999, sColor: '', 'sTamaño': '', dFechNac: null },
      ];
      this.mascotaSelect = this.mascotas[0];
      await this.llenarMascota();
    } else {
      this.mascotas = [];
      this.mascotaEncontrada = false;
      this.mascotaSelect = { iIdMascota: 0, sNomMascota: NUEVA_MASCOTA, iIdRaza: 0, sColor: '', 'sTamaño': '', dFechNac: null };
      this.vaciarMascota();
    }
  }

  /** Legacy LlenarMascota(): autocompleta el formulario con la mascota elegida. */
  async llenarMascota(): Promise<void> {
    const sel = this.mascotaSelect;
    if (!sel || sel.sNomMascota === NUEVA_MASCOTA) {
      this.vaciarMascota();
      return;
    }
    this.nombreMascota = sel.sNomMascota;
    this.colorMasc = sel.sColor || 'No Aplica';
    this.fechaNMascota = sel.dFechNac ? new Date(String(sel.dFechNac)) : null;
    this.tamaMasc = this.tamanos.find((t) => t.cTama === sel['sTamaño']) ?? this.tamanos[0];

    const raza = this.todasLasRazas.find((r) => r.iIdRaza === sel.iIdRaza);
    if (raza) {
      this.tipoMas = this.tipos.find((t) => t.iIdTipoMascota === raza.iIdTipoMascota) ?? this.tipoMas;
      const resp = await this.api.getRazasPorTipo(raza.iIdTipoMascota);
      if (resp.status && resp.data) {
        this.razas = resp.data;
      }
      this.razaMasc = this.razas.find((r) => r.iIdRaza === raza.iIdRaza) ?? raza;
    }
  }

  /** Legacy GetRazasXtipo(): al cambiar el tipo filtra las razas. */
  async getRazasXTipo(): Promise<void> {
    if (!this.tipoMas) return;
    const resp = await this.api.getRazasPorTipo(this.tipoMas.iIdTipoMascota);
    if (resp.status && resp.data) {
      this.razas = resp.data;
      this.razaMasc = this.razas[0] ?? null;
    }
  }

  /** Legacy UsuarioAntiguo(): datos bloqueados para clientes existentes. */
  usuarioAntiguo(): void {
    if (!this.canedit) {
      this.cambioDatos = true;
      this.toast.warn(
        'Cambio Bloqueado',
        'Los datos asociado a este rut se encuentran bloqueados por cuestiones de seguridad, se enviara un notificacion a nuestros encargados para realizar los cambios en su proxima visita'
      );
    }
  }

  /** Legacy AgregarCliente(): valida, guarda cliente + mascota y navega a /Agendar. */
  async agregarCliente(): Promise<void> {
    if (!this.validarDatos()) {
      return;
    }
    const rutadd = normalizeRutForApi(this.rut);
    const addCli: AgregarClienteRequest = {
      acc: 'N',
      idcli: 0,
      rutCli: rutadd,
      nom: this.nombre,
      fono: this.numTel,
      direc: this.direccion,
      mail: this.correo,
      nac: this.getFechas(this.fechaN ?? new Date()),
      idPrev: 0,
      tit: !this.titular,
      sex: this.sexo === 'Masculino' ? 'M' : 'F',
    };

    this.cargaCompleta.set(true);
    try {
      const existente = await this.api.traerClientePorRut(rutadd);
      if (!existente.status) {
        // Cliente nuevo
        const resp = await this.api.agregarCliente(addCli);
        if (resp.status && resp.idCliente !== undefined) {
          this.idDueno = Number(resp.idCliente);
        }
      } else {
        this.idDueno = Number(existente.idCli ?? this.idDueno);
        if (this.canedit) {
          await this.api.agregarCliente({ ...addCli, acc: 'U', idCli: Number(existente.idCli ?? 0) });
        }
      }

      this.persistirClienteSesion(addCli);

      if (!this.mascotaSelect || this.mascotaSelect.sNomMascota === NUEVA_MASCOTA) {
        await this.crearMascota();
      } else {
        await this.actualizarMascota();
      }

      await this.router.navigate([this.canedit ? '/DashBoard' : '/Agendar']);
    } catch {
      this.toast.error('Error al guardar los datos');
    } finally {
      this.cargaCompleta.set(false);
    }
  }

  /** Legacy CrearMascota(): AdministracionMascotas acc 'N'. */
  private async crearMascota(): Promise<void> {
    const resp = await this.api.agregarMascota({
      acc: 'N',
      idMascota: 0,
      nomMascota: this.nombreMascota,
      idCli: this.idDueno,
      idRaza: this.razaMasc?.iIdRaza ?? 0,
      color: this.colorMasc,
      'tamaño': this.tamaMasc.cTama,
      fecNac: this.getFechas(this.fechaNMascota ?? new Date()),
    });
    this.actualizarMascotaSesion(Number(resp.idMas ?? 0));
  }

  /** Legacy ActualizarMascota(): AdministracionMascotas acc 'U'. */
  private async actualizarMascota(): Promise<void> {
    const resp = await this.api.agregarMascota({
      acc: 'U',
      idMascota: this.mascotaSelect?.iIdMascota ?? 0,
      nomMascota: this.nombreMascota,
      idCli: this.idDueno,
      idRaza: this.razaMasc?.iIdRaza ?? 0,
      color: this.colorMasc,
      'tamaño': this.tamaMasc.cTama,
      fecNac: this.getFechas(this.fechaNMascota ?? new Date()),
    });
    this.actualizarMascotaSesion(Number(resp.idMas ?? this.mascotaSelect?.iIdMascota ?? 0));
  }

  /** Guarda en localStorage el objeto Cliente compatible con legacy y /Agendar. */
  private persistirClienteSesion(addCli: AgregarClienteRequest): void {
    const cliente: ClienteSesionLegacy = {
      ...addCli,
      idcli: this.idDueno,
      camCli: this.cambioDatos,
      NombreMasc: this.nombreMascota,
      IdMasc: this.mascotaSelect?.iIdMascota ?? 0,
      // Alias que consume datos-agenda.component
      id: this.idDueno,
      idMas: this.mascotaSelect?.iIdMascota ?? 0,
      nombre: this.nombre,
      nombreMascota: this.nombreMascota,
      telefono: this.numTel,
    };
    this.session.setCliente(cliente);
  }

  private actualizarMascotaSesion(idMas: number): void {
    if (this.mascotaSelect) {
      this.mascotaSelect.iIdMascota = idMas;
    }
    this.session.mergeCliente({ IdMasc: idMas, idMas });
  }

  /** Legacy validardatos() simplificado pero equivalente. */
  private validarDatos(): boolean {
    this.direccion = this.direccion || 'Aeropuerto 7500';
    this.colorMasc = this.colorMasc || 'No Aplica';
    if (!this.fechaN) {
      this.fechaN = new Date();
    }
    this.rutValidoText = '';
    this.nombreValidoText = '';
    this.telefonoValidoText = '';
    this.emailValidoText = '';
    let valido = true;

    if (this.rut === '' || !isValidRut(this.rut)) {
      this.rutValidoText = 'El Rut ingresado es invalido';
      valido = false;
    }
    if (this.nombre.length < 3) {
      this.nombreValidoText = 'El Nombre no puede tener menos de 3 letras';
      valido = false;
    }
    // Legacy compexreg_tel(): antepone +56 y valida formato
    if (this.numTel !== '' && !this.numTel.startsWith('+56')) {
      this.numTel = '+56' + this.numTel;
    }
    if (!/^\+\d{11}$/.test(this.numTel)) {
      this.telefonoValidoText =
        this.numTel === '+56' || this.numTel === ''
          ? 'El telefono no puede estar vacio'
          : 'El formato de telefono es invalido';
      valido = false;
    }
    if (this.correo === '') {
      this.emailValidoText = 'El email no puede estar vacio';
      valido = false;
    } else if (!/^[\w.-]+@([\w-]+\.)+[\w-]{2,4}$/.test(this.correo)) {
      this.emailValidoText = 'Formato de correo invalido';
      valido = false;
    }

    if (this.nombreMascota.length <= 1) {
      this.toast.warn('Datos Incompletos', 'Debe LLenar todos los datos de la mascota');
      return false;
    }
    if (!this.fechaNMascota || this.getFechas(this.fechaNMascota) > this.getFechas(new Date())) {
      this.toast.warn('Datos Incompletos', 'La fecha de nacimiento es incorrecta');
      return false;
    }
    return valido;
  }

  private vaciarMascota(): void {
    this.nombreMascota = '';
    this.colorMasc = 'No Aplica';
    this.fechaNMascota = null;
  }

  private vaciarPaciente(): void {
    this.mascotaEncontrada = false;
    this.mascotas = [];
    this.idDueno = 0;
    this.nombre = '';
    this.correo = '';
    this.fechaN = null;
    this.numTel = '';
    this.direccion = 'Aeropuerto 7500';
  }

  /** Legacy getfechas(): formato yyyy-MM-dd para la API. */
  private getFechas(date: Date): string {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }
}
