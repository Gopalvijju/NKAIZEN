import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    const routerMock = { navigate: jest.fn() };

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        AuthService,
        { provide: Router, useValue: routerMock }
      ]
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should login successfully and set session', () => {
    const mockRes = { accessToken: 'token123', user: { name: 'Admin', role: 'admin' } };
    
    service.login('admin@nkaizen.com', 'pass', 'ORG1').subscribe(res => {
      expect(res.accessToken).toBe('token123');
    });

    const req = httpMock.expectOne(`${service['apiUrl']}/auth/login`);
    expect(req.request.method).toBe('POST');
    req.flush(mockRes);
  });

  it('should logout and clear storage', () => {
    const removeSpy = jest.spyOn(Storage.prototype, 'removeItem');
    service.logout();
    expect(removeSpy).toHaveBeenCalledWith('nk_token');
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });
});
