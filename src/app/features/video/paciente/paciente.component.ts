import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

@Component({
  selector: 'app-paciente',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="video-page">
      <h2>Videollamada</h2>
      @if (jitsiUrl()) {
        <iframe [src]="jitsiUrl()" allow="camera; microphone; fullscreen" class="jitsi-frame"></iframe>
      } @else {
        <p>Cargando sala...</p>
      }
      <a routerLink="/DashBoard">Salir</a>
    </div>
  `,
  styles: [
    `
      .video-page {
        max-width: 960px;
        margin: 0 auto;
      }
      .jitsi-frame {
        width: 100%;
        height: 70vh;
        border: none;
        border-radius: 8px;
      }
    `,
  ],
})
export class PacienteComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly sanitizer = inject(DomSanitizer);
  readonly jitsiUrl = signal<SafeResourceUrl | null>(null);

  ngOnInit(): void {
    const room =
      this.route.snapshot.queryParamMap.get('room') ??
      JSON.parse(sessionStorage.getItem('citaFicha') ?? '{}')?.codAge ??
      'agenda-veterinaria';
    const url = `https://meet.jit.si/${encodeURIComponent(String(room))}#config.prejoinPageEnabled=false`;
    this.jitsiUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(url));
  }
}
