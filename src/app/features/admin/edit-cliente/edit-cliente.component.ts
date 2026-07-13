import { Component } from '@angular/core';
import { DatosClienteComponent } from '../../public/datos-cliente/datos-cliente.component';

@Component({
  selector: 'app-edit-cliente',
  standalone: true,
  imports: [DatosClienteComponent],
  template: `
    <div class="page-container">
      <div class="admin-banner">
        <i class="pi pi-pencil"></i>
        Modo edición de cliente — los cambios se guardan al continuar
      </div>
      <app-datos-cliente [canedit]="true" />
    </div>
  `,
  styles: [
    `
      .page-container {
        max-width: none;
        padding: 0;
      }
      .admin-banner {
        margin: 0 var(--space-md) var(--space-md);
      }
    `,
  ],
})
export class EditClienteComponent {}
