import { ClienteData, DatosCita, EmailSendRequest } from '../core/models/api.models';

function esc(value: unknown): string {
  if (value == null) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function row(label: string, value: unknown): string {
  return `<tr><td style="padding:10px 0;border-bottom:1px solid #ecf0f1;"><div style="font-size:11px;letter-spacing:0.15em;color:#667f7f;text-transform:uppercase;">${label}</div><div style="font-size:16px;font-weight:600;color:#2D3E50;">${esc(value)}</div></td></tr>`;
}

function footer(cancelacionUrl: string): string {
  return `<p style="margin-top:24px;padding-top:16px;border-top:1px solid #ecf0f1;font-size:12px;color:#667f7f;text-align:right;">Teléfono: +56(2) 2789 2830<br>Whatsapp: +56 9 9188 7304<br>Dirección: Av. Aeropuerto #7500, Cerrillos</p><div style="margin-top:14px;text-align:center;"><p style="margin:0 0 8px;font-size:13px;color:#2a3837;">Si desea cancelar su cita, ingrese a:</p><a href="${esc(cancelacionUrl)}" style="display:inline-block;background:#2D3E50;color:#ffffff;text-decoration:none;padding:10px 16px;border-radius:4px;font-size:13px;font-weight:600;">Cancelar cita</a></div>`;
}

function wrapHtml(title: string, inner: string): string {
  return `<!DOCTYPE html><html><body style="margin:0;background:#ECF3FD;padding:24px 0;font-family:Arial,Helvetica,sans-serif;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center"><table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background:#fff;border:1px solid #2D3E50;"><tr><td style="background:#2D3E50;color:#fff;padding:16px 20px;font-size:18px;font-weight:bold;">Clínica Veterinaria Oeste</td></tr><tr><td style="padding:24px 28px;">${inner}</td></tr></table></td></tr></table></body></html>`;
}

export class AppointmentEmailBuilder {
  static buildResumen(
    cliente: ClienteData,
    cita: DatosCita,
    cancelacionUrl: string
  ): EmailSendRequest {
    const nombre = String(cliente.nombre ?? cliente['nom'] ?? cliente['nomCli'] ?? '');
    const filas =
      row('CLIENTE', cita.Nombremasc) +
      row('Doctor', cita.Doctor) +
      row('SEDE', cita.Sucursal) +
      row('Ubicada en', cita.Direccion) +
      row('Área de', cita.Especialidad);
    const inst = `<p style="margin:16px 0;font-size:14px;color:#2a3837;">Por favor presentarse 10 min antes de la hora agendada el día <strong>${esc(cita.fecha)}</strong> a las <strong>${esc(cita.hora)}h</strong></p>`;
    const cod =
      cita.codigoCita != null && String(cita.codigoCita).length
        ? `<p style="margin:8px 0;font-size:14px;color:#2a3837;">Cod Cancelación: <strong>${esc(cita.codigoCita)}</strong></p>`
        : '';
    const nota =
      cita.descripcion != null && String(cita.descripcion).length
        ? `<p style="margin:8px 0;font-size:14px;color:#667f7f;">Nota al médico: ${esc(cita.descripcion)}</p>`
        : '';
    const inner = `<p style="margin:0 0 6px;font-size:18px;color:#2D3E50;"><strong>Estimado ${esc(nombre)}</strong></p><p style="margin:0 0 18px;font-size:14px;color:#2a3837;">Su cita ha sido programada.</p><table width="100%" cellspacing="0" cellpadding="0">${filas}</table>${inst}${cod}${nota}${footer(cancelacionUrl)}`;
    const htmlContent = wrapHtml('Confirmación', inner);
    const textContent = `Estimado ${nombre}\n\nSu cita ha sido programada.\n\nCLIENTE: ${cita.Nombremasc}\nDoctor: ${cita.Doctor}\nSEDE: ${cita.Sucursal}\nUbicada en: ${cita.Direccion}\nÁrea de: ${cita.Especialidad}\n\nPor favor presentarse 10 min antes el día ${cita.fecha} a las ${cita.hora}h\n${cita.codigoCita ? `Cod Cancelación: ${cita.codigoCita}\n` : ''}${cita.descripcion ? `Nota al médico: ${cita.descripcion}\n` : ''}\nTel +56(2) 2789 2830 | Whatsapp +56 9 9188 7304\nCancelar: ${cancelacionUrl}`;
    return {
      to: [cliente.mail ?? ''],
      cc: [],
      bcc: [],
      subject: 'Confirmación de tu cita',
      htmlContent,
      textContent,
      attachments: [],
    };
  }

  static buildSobrecupo(
    to: string,
    nombre: string,
    detalle: string,
    cancelacionUrl: string
  ): EmailSendRequest {
    const inner = `<p style="margin:0 0 6px;font-size:18px;color:#2D3E50;"><strong>Estimado ${esc(nombre)}</strong></p><p style="margin:0 0 18px;font-size:14px;color:#2a3837;">Su cita de sobrecupo ha sido confirmada.</p><p style="font-size:14px;color:#2a3837;">${esc(detalle)}</p>${footer(cancelacionUrl)}`;
    return {
      to: [to],
      cc: [],
      bcc: [],
      subject: 'Confirmación cita sobrecupo',
      htmlContent: wrapHtml('Sobrecupo', inner),
      textContent: `Estimado ${nombre}\n\nSu cita de sobrecupo ha sido confirmada.\n\n${detalle}\n\nCancelar: ${cancelacionUrl}`,
      attachments: [],
    };
  }

  static buildRotatorio(
    to: string,
    nombre: string,
    horariosHtml: string,
    cancelacionUrl: string
  ): EmailSendRequest {
    const inner = `<p style="margin:0 0 6px;font-size:18px;color:#2D3E50;"><strong>Estimado ${esc(nombre)}</strong></p><p style="margin:0 0 18px;font-size:14px;color:#2a3837;">Sus citas rotatorias han sido programadas:</p>${horariosHtml}${footer(cancelacionUrl)}`;
    return {
      to: [to],
      cc: [],
      bcc: [],
      subject: 'Confirmación citas rotatorias',
      htmlContent: wrapHtml('Rotatorio', inner),
      textContent: `Estimado ${nombre}\n\nSus citas rotatorias han sido programadas.\n\nCancelar: ${cancelacionUrl}`,
      attachments: [],
    };
  }
}
