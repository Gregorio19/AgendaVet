import { Component } from '@angular/core';
import { DatosClienteComponent } from '../../public/datos-cliente/datos-cliente.component';

/** Página admin /EditCliente. Wrapper legacy sobre DatosCliente con edición habilitada. */
@Component({
  selector: 'app-edit-cliente',
  standalone: true,
  imports: [DatosClienteComponent],
  template: `<app-datos-cliente [canedit]="true" />`,
})
export class EditClienteComponent {}
