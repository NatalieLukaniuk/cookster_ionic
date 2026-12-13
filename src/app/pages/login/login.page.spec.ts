import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { AuthService } from 'src/app/services/auth.service';
import {
  createActivatedRouteMock,
  createAuthServiceMock,
  createCredentialsFormFixture,
  createRouterMock,
  MockIonInputComponent,
} from 'src/testing/mocks';
import { LoginPage } from './login.page';

describe('LoginPage', () => {
  let component: LoginPage;
  let fixture: ComponentFixture<LoginPage>;
  let authService: ReturnType<typeof createAuthServiceMock>;
  let router: ReturnType<typeof createRouterMock>;
  let route: ReturnType<typeof createActivatedRouteMock>;

  beforeEach(async () => {
    authService = createAuthServiceMock();
    router = createRouterMock();
    route = createActivatedRouteMock({}, {
      queryParams: { returnUrl: '/tabs/recipies' },
    });

    await TestBed.configureTestingModule({
      declarations: [LoginPage, MockIonInputComponent],
      imports: [CommonModule, ReactiveFormsModule],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: Router, useValue: router },
        { provide: ActivatedRoute, useValue: route },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('initializes required email and six-character password validators', () => {
    expect(component.loginForm.invalid).toBe(true);
    expect(component.loginForm.controls['username'].hasError('required')).toBe(true);
    expect(component.loginForm.controls['password'].hasError('required')).toBe(true);

    component.loginForm.controls['username'].setValue('not-an-email');
    component.loginForm.controls['password'].setValue('12345');
    expect(component.loginForm.controls['username'].hasError('email')).toBe(true);
    expect(component.loginForm.controls['password'].hasError('minlength')).toBe(true);
    expect(fixture.nativeElement.querySelector('ion-button[type="submit"]').disabled).toBe(true);
    expect(authService.loginUser).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('submits the credentials once and navigates to the existing root target', () => {
    const credentials = createCredentialsFormFixture({
      username: 'cook@example.com',
      password: 'secret1',
    });
    component.loginForm.setValue(credentials.getRawValue());

    component.submit();

    expect(authService.loginUser).toHaveBeenCalledOnce();
    expect(authService.loginUser).toHaveBeenCalledWith('cook@example.com', 'secret1');
    expect(router.navigate).toHaveBeenCalledOnce();
    // The existing handler ignores the returnUrl query parameter.
    expect(router.navigate).toHaveBeenCalledWith(['']);
  });

  it('keeps the existing immediate navigation even when the login call reports failure', () => {
    const credentials = createCredentialsFormFixture();
    component.loginForm.setValue(credentials.getRawValue());
    authService.loginUser.mockReturnValue(Promise.resolve(false));

    component.submit();

    expect(authService.loginUser).toHaveBeenCalledOnce();
    expect(router.navigate).toHaveBeenCalledWith(['']);
  });

  it('navigates to registration relative to the current route', () => {
    component.goRegistration();

    expect(router.navigate).toHaveBeenCalledOnce();
    expect(router.navigate).toHaveBeenCalledWith(['register'], { relativeTo: route });
  });
});
