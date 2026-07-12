# Agenda Veterinaria — agenda-web

Reconstrucción en **Angular 19** del front de agenda clínica veterinaria, con paridad de rutas respecto al despliegue legacy en `FrontDespliegue/agenda`.

## Stack

- Angular 19 (standalone, lazy routes)
- PrimeNG 19 + PrimeIcons
- RxJS + HttpClient
- Google Maps (`@angular/google-maps`)
- Jitsi (videollamada vía iframe)

## APIs

| Servicio | URL |
|----------|-----|
| Agenda | `https://srvagenda.vetoeste.cl/api/v1` |
| Email (Brevo) | `https://emailapi.agendaveterinaria.cl/api/Email/send` |
| Imágenes | `https://image.vetoeste.cl/` |

## Scripts

```bash
npm start          # dev server
npm run build      # build producción → dist/agenda-web
npm test           # unit tests
```

## Estructura

```
src/app/
  core/       # config, guards, stores, interceptors
  api/        # AgendaApiService, EmailApiService, FichaMedicaApiService
  shared/     # layout, validadores, componentes UI
  features/   # public, admin, appointments, clinical, video
```

## Documentación interna

Ver carpeta `Docs/` (ignorada en git por defecto).

## Despliegue

Ver `Docs/07-configuracion-despliegue.md` para cutover a producción.
