import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { MessageService } from 'primeng/api';
import { FileUpload, FileUploadHandlerEvent } from 'primeng/fileupload';
import { ProgressSpinner } from 'primeng/progressspinner';
import { TableModule } from 'primeng/table';
import { Toast } from 'primeng/toast';
import { AgendaApiService } from '../../../api/agenda-api.service';
import { isValidRut, normalizeRutForApi, stripRut } from '../../../shared/utils/rut.util';

interface DoctorLegacy {
  iIdDoc: number;
  sRutDoc: string;
  sNombre: string;
  sNumTel: string;
  sMail: string;
  sNomIma?: string;
  sPass?: string;
  sInfoDoc?: string;
  bDocHab?: boolean;
  [key: string]: unknown;
}

interface DoctorCol {
  header: string;
  nombre: string;
}

interface AdminDoctorPayload {
  acc: 'N' | 'U';
  idDoc: number;
  rutDoc: string;
  nom: string;
  fono: string;
  mail: string;
  nomIma: string;
  pass: string;
  infoDoc: string;
  hab: boolean;
  [key: string]: unknown;
}

/**
 * Página admin /Doctor. Paridad con DoctorComponent legacy:
 * CRUD vía AdministracionDoctores y foto vía GuardarImagen.
 */
@Component({
  selector: 'app-doctor',
  standalone: true,
  imports: [FormsModule, Toast, TableModule, FileUpload, ProgressSpinner],
  providers: [MessageService],
  templateUrl: './doctor.component.html',
  styleUrl: './doctor.component.scss',
})
export class DoctorComponent implements OnInit {
  private readonly api = inject(AgendaApiService);
  private readonly messageService = inject(MessageService);
  private readonly domSanitizer = inject(DomSanitizer);

  cargaCompleta = false;
  editar = false;
  id = 0;

  rut = '';
  nombre = '';
  tel = '';
  mail = '';
  pass = '';
  nomImagen = '';
  infoDoc = '';
  hab = 'Habilitado';

  rutValido = true;
  nombreValido = true;
  telefonoValido = true;
  emailValido = true;
  passValido = true;

  rutValidoText = '';
  nombreValidoText = '';
  telefonoValidoText = '';
  emailValidoText = '';
  passValidoText = '';

  doctores: DoctorLegacy[] = [];
  imagenUrl: SafeUrl | string = '';
  private uploadFileRef: File | null = null;

  readonly cols: DoctorCol[] = [
    { header: 'Nombre', nombre: 'sNombre' },
    { header: 'Rut', nombre: 'sRutDoc' },
    { header: 'Telefono', nombre: 'sNumTel' },
    { header: 'Correo', nombre: 'sMail' },
  ];

  ngOnInit(): void {
    this.hab = 'Habilitado';
    void this.traerDoctor();
  }

  /** Legacy TraerDoctor(). */
  async traerDoctor(): Promise<void> {
    this.cargaCompleta = true;
    const respuesta = await this.api.getDatosByAcc('D');
    this.doctores = (respuesta.dataDoc as DoctorLegacy[] | undefined) ?? [];
    this.cargaCompleta = false;
  }

  /** Legacy Doctor_seleccionado(). */
  doctorSeleccionado(doc: DoctorLegacy): void {
    this.rutValidoText = '';
    this.nombreValidoText = '';
    this.telefonoValidoText = '';
    this.emailValidoText = '';
    this.editar = true;
    this.id = doc.iIdDoc;
    this.rut = doc.sRutDoc;
    this.nombre = doc.sNombre;
    this.tel = doc.sNumTel;
    this.mail = doc.sMail;
    this.nomImagen = doc.sNomIma ?? '';
    this.infoDoc = doc.sInfoDoc ?? '';
    this.pass = doc.sPass ?? '';
    this.hab = doc.bDocHab === true ? 'Habilitado' : 'Deshabilitado';
  }

  /** Legacy AgregarDosctor(). */
  async agregarDoctor(): Promise<void> {
    this.cargaCompleta = true;

    if (this.rut === '') {
      this.rutValido = false;
      this.rutValidoText = 'El Rut no puede estar vacio';
    }
    if (this.nombre === '') {
      this.nombreValido = false;
      this.nombreValidoText = 'El Nombre no puede estar vacio';
    }
    if (this.nombre.length < 4) {
      this.nombreValido = false;
      this.nombreValidoText = 'El Nombre no puede tener menos de 3 caracteres';
    }
    if (this.tel === '') {
      this.telefonoValido = false;
      this.telefonoValidoText = 'El telefono no puede estar vacio';
    }
    if (this.mail === '') {
      this.emailValido = false;
      this.emailValidoText = 'El email no puede estar vacio';
    }
    if (this.pass.length < 6) {
      this.passValido = false;
      this.passValidoText = 'La contrasela no puede estar vacio o ser menor a 6 digitos';
    } else {
      const rutadd = this.normalizeRutLegacy(this.rut);
      for (const element of this.doctores) {
        if (element.sRutDoc === rutadd) {
          this.rutValido = false;
          this.rutValidoText = 'El Rut ya se encuentra usado por otro doctor';
        }
      }

      if (
        this.rutValido === false ||
        this.nombreValido === false ||
        this.telefonoValido === false ||
        this.emailValido === false ||
        this.passValido === false
      ) {
        this.cargaCompleta = false;
        return;
      }

      const payload = this.buildPayload('N', 0, rutadd);
      const respuesta = await this.api.administracionDoctores(payload);
      if (respuesta.message === 'OK') {
        this.doctores = (respuesta.data as DoctorLegacy[] | undefined) ?? this.doctores;
        this.toastSuccess('Ingreso Correcto', 'Los datos del doctor se han Agregado correctamente');
      } else {
        this.toastError(
          'Error al Ingresar',
          `Ha ocurrido un error al agregar los datos: ${String(respuesta.message ?? '')}`
        );
      }
    }

    this.cargaCompleta = false;
  }

  /** Legacy ActualizarDosctor(). */
  async actualizarDoctor(): Promise<void> {
    this.cargaCompleta = true;

    if (this.rut === '') {
      this.rutValido = false;
      this.rutValidoText = 'El Rut no puede estar vacio';
    }
    if (this.nombre === '') {
      this.nombreValido = false;
      this.nombreValidoText = 'El Nombre no puede estar vacio';
    }
    if (this.nombre.length < 4) {
      this.nombreValido = false;
      this.nombreValidoText = 'El Nombre no puede tener menos de 3 letras';
    }
    if (this.tel === '') {
      this.telefonoValido = false;
      this.telefonoValidoText = 'El telefono no puede estar vacio';
    }
    if (this.mail === '') {
      this.emailValido = false;
      this.emailValidoText = 'El email no puede estar vacio';
    }
    if (this.pass.length < 6) {
      this.passValido = false;
      this.passValidoText = 'La contrasela no puede estar vacio o ser menor a 6 digitos';
    }

    if (
      this.rutValido === false ||
      this.nombreValido === false ||
      this.telefonoValido === false ||
      this.emailValido === false ||
      this.passValido === false
    ) {
      this.cargaCompleta = false;
      return;
    }

    const rutadd = this.normalizeRutLegacy(this.rut);
    const payload = this.buildPayload('U', this.id, rutadd);
    const respuesta = await this.api.administracionDoctores(payload);

    if (respuesta.message === 'OK') {
      this.doctores = (respuesta.data as DoctorLegacy[] | undefined) ?? this.doctores;
      this.toastSuccess('Actualizacion Correcta', 'Los datos del doctor se han actulizado correctamente');
    } else {
      this.toastError(
        'Error al actualizar',
        `Ha ocurrido un error al actualizar los datos: ${String(respuesta.message ?? '')}`
      );
    }

    this.cargaCompleta = false;
  }

  /** Legacy ComprobarNombre(). */
  comprobarNombre(): void {
    if (this.nombre === '') {
      this.nombreValido = false;
      this.nombreValidoText = 'El Nombre no puede estar vacio';
    } else if (this.nombre.length < 4) {
      this.nombreValido = false;
      this.nombreValidoText = 'El Nombre no puede tener menos de 3 caracteres';
    } else {
      this.nombreValido = true;
      this.nombreValidoText = '';
    }
  }

  /** Legacy Comprobarpass(). */
  comprobarPass(): void {
    if (this.pass.length < 6) {
      this.passValido = false;
      this.passValidoText = 'La contraseña no puede estar vacio o ser menor a 6 digitos';
    } else {
      this.passValido = true;
      this.passValidoText = '';
    }
  }

  /** Legacy comprobarRut(). */
  comprobarRut(): void {
    const rutadd = this.normalizeRutLegacy(this.rut);
    this.rutValido = isValidRut(rutadd);
    this.rutValidoText = this.rutValido ? '' : ' EL Rut ingresado es invalido';
  }

  /** Legacy compexreg_email(). */
  comprobarEmail(): void {
    if (this.mail !== '') {
      if (!/^[\w-.]+@([\w-]+\.)+[\w-]{2,4}$/.test(this.mail)) {
        this.emailValido = false;
        this.emailValidoText = 'Formato de correo invalido';
      } else {
        this.emailValido = true;
        this.emailValidoText = '';
      }
    } else {
      this.emailValido = false;
      this.emailValidoText = 'El correo no puede estar vacio';
    }
  }

  /** Legacy compexreg_tel(). */
  comprobarTelefono(): void {
    if (this.tel !== '') {
      if (!/^\+{1}([0-9]){11}$/.test(this.tel)) {
        this.telefonoValido = false;
        this.telefonoValidoText = 'El formato de telefono es invalido';
      } else {
        this.telefonoValido = true;
        this.telefonoValidoText = '';
      }
    } else {
      this.telefonoValido = false;
      this.telefonoValidoText = 'El telefono se encuentra vacio';
    }
  }

  /** Legacy uploadFile(). */
  async uploadFile(event: FileUploadHandlerEvent, fileUpload: FileUpload): Promise<void> {
    this.cargaCompleta = true;

    if (!this.rut) {
      this.toastError('Error', 'Primero debe ingresar el rut del Doctor');
      this.cargaCompleta = false;
      return;
    }

    this.toastInfo('Cargando Archivo', 'La foto de perfil se esta guardando');

    const file = event.files[0];
    if (!file) {
      this.cargaCompleta = false;
      return;
    }

    this.uploadFileRef = file;
    this.imagenUrl = this.domSanitizer.bypassSecurityTrustUrl(URL.createObjectURL(file));

    await this.delay(2000);

    const base64 = await this.readFileAsBase64(file);
    const imagen = base64.split('base64,')[1] ?? base64;

    await this.api.guardarImagen({
      imagen,
      rut: this.rut,
    });

    fileUpload.clear();
    this.toastSuccess('Foto guardada Correctamente', 'La foto de perfil se ha guardado correctamente');
    this.cargaCompleta = false;
  }

  private buildPayload(acc: 'N' | 'U', idDoc: number, rutDoc: string): AdminDoctorPayload {
    return {
      acc,
      idDoc,
      rutDoc,
      nom: this.nombre,
      fono: this.tel,
      mail: this.mail,
      nomIma: rutDoc,
      pass: this.pass,
      infoDoc: this.infoDoc,
      hab: this.hab === 'Habilitado',
    };
  }

  private normalizeRutLegacy(value: string): string {
    const limpio = stripRut(value);
    if (limpio.length < 2) return value;
    return normalizeRutForApi(value);
  }

  private readFileAsBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private toastSuccess(summary: string, detail: string): void {
    this.messageService.clear();
    this.messageService.add({ key: 'tc', severity: 'success', summary, detail });
  }

  private toastError(summary: string, detail: string): void {
    this.messageService.clear();
    this.messageService.add({ key: 'tc', severity: 'error', summary, detail });
  }

  private toastInfo(summary: string, detail: string): void {
    this.messageService.clear();
    this.messageService.add({ key: 'tc', severity: 'info', summary, detail });
  }
}
