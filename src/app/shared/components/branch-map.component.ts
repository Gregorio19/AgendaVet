import { Component, input, signal, effect, inject } from '@angular/core';
import { GoogleMap, MapMarker } from '@angular/google-maps';
import { MapsService } from '../../api/maps.service';

@Component({
  selector: 'app-branch-map',
  standalone: true,
  imports: [GoogleMap, MapMarker],
  template: `
    @if (center()) {
      <google-map [height]="height()" [width]="'100%'" [center]="center()!" [zoom]="15">
        <map-marker [position]="center()!" />
      </google-map>
    } @else {
      <div class="map-placeholder">Mapa no disponible</div>
    }
  `,
  styles: [
    `
      .map-placeholder {
        height: 200px;
        background: linear-gradient(135deg, var(--color-surface) 0%, #e0f2fe 100%);
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--color-text-muted);
        border-radius: var(--radius-md);
        border: 1px dashed var(--color-border);
        font-size: var(--font-size-sm);
      }
    `,
  ],
})
export class BranchMapComponent {
  private readonly maps = inject(MapsService);
  readonly address = input<string>('');
  readonly height = input('200px');
  readonly center = signal<google.maps.LatLngLiteral | null>(null);

  constructor() {
    effect(() => {
      const addr = this.address();
      if (addr) {
        void this.maps.geocodeAddress(addr).then((r) => {
          const lat = r.lat ?? r.data?.lat;
          const lng = r.lng ?? r.data?.lng;
          if (lat != null && lng != null) {
            this.center.set({ lat: Number(lat), lng: Number(lng) });
          }
        });
      }
    });
  }
}
