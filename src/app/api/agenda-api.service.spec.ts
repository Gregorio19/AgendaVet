import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { AgendaApiService } from './agenda-api.service';
import { AppConfigService } from '../core/config/app-config.service';

describe('AgendaApiService', () => {
  let service: AgendaApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        AgendaApiService,
        {
          provide: AppConfigService,
          useValue: {
            load: () => Promise.resolve({ Api_base: 'https://srvagenda.vetoeste.cl/api/v1' }),
            apiBase: 'https://srvagenda.vetoeste.cl/api/v1',
          },
        },
      ],
    });
    service = TestBed.inject(AgendaApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('login POST a /Listar/login', fakeAsync(() => {
    let resp: { status?: boolean; idusu?: number } | undefined;
    void service.login({ usu: 'admin', pass: 'secret' }).then((r) => (resp = r));
    tick();
    const req = httpMock.expectOne('https://srvagenda.vetoeste.cl/api/v1/Listar/login');
    expect(req.request.body).toEqual({ usu: 'admin', pass: 'secret' });
    req.flush({ status: true, idusu: 1 });
    tick();
    expect(resp?.status).toBe(true);
    expect(resp?.idusu).toBe(1);
  }));
});
