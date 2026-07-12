import { AppointmentEmailBuilder } from './appointment-email.builder';

describe('AppointmentEmailBuilder', () => {
  const cancelUrl = 'https://www.agenda.vetoeste.cl/Cancelacion';

  it('buildResumen incluye datos de cita y link cancelación', () => {
    const payload = AppointmentEmailBuilder.buildResumen(
      { nombre: 'Juan', mail: 'juan@test.cl' },
      {
        Nombremasc: 'Firulais',
        Doctor: 'Dr. Pérez',
        Sucursal: 'Cerrillos',
        Direccion: 'Av. Aeropuerto 7500',
        Especialidad: 'General',
        fecha: '15/07/2026',
        hora: '10:00',
        codigoCita: 'ABC123',
      },
      cancelUrl
    );

    expect(payload.to).toEqual(['juan@test.cl']);
    expect(payload.subject).toContain('Confirmación');
    expect(payload.htmlContent).toContain('Firulais');
    expect(payload.htmlContent).toContain(cancelUrl);
    expect(payload.textContent).toContain('ABC123');
  });

  it('buildSobrecupo genera subject sobrecupo', () => {
    const payload = AppointmentEmailBuilder.buildSobrecupo(
      'a@test.cl',
      'María',
      'Fecha: 01/01/2026',
      cancelUrl
    );
    expect(payload.subject.toLowerCase()).toContain('sobrecupo');
    expect(payload.htmlContent).toContain('María');
  });
});
