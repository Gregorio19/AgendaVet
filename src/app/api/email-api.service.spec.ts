import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { EmailApiService } from './email-api.service';
import { AppConfigService } from '../core/config/app-config.service';

describe('EmailApiService', () => {
  let service: EmailApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        EmailApiService,
        {
          provide: AppConfigService,
          useValue: {
            load: () =>
              Promise.resolve({
                Api_base: 'https://srvagenda.vetoeste.cl/api/v1',
                EmailApi_base: 'https://emailapi.agendaveterinaria.cl',
                Url_Imagen: '',
                Mensaje_WhatsApp: { mostrar: false, titulo: '', mensaje: '', numero_whatsapp: '', duracion: 0 },
              }),
            emailApiBase: 'https://emailapi.agendaveterinaria.cl',
          },
        },
      ],
    });
    service = TestBed.inject(EmailApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('send POST a Email API', async () => {
    const reqBody = {
      to: ['test@example.com'],
      cc: [],
      bcc: [],
      subject: 'Test',
      htmlContent: '<p>Hola</p>',
      textContent: 'Hola',
      attachments: [],
    };
    const promise = service.send(reqBody);
    await Promise.resolve();
    const httpReq = httpMock.expectOne('https://emailapi.agendaveterinaria.cl/api/Email/send');
    expect(httpReq.request.method).toBe('POST');
    httpReq.flush({ ok: true });
    const result = await promise;
    expect(result.ok).toBeTrue();
  });
});
