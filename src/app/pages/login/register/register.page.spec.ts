import { CommonModule } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/services/auth.service';
import {
  createAuthServiceMock,
  createCredentialsFormFixture,
  createRouterMock,
  MockIonInputComponent,
} from 'src/testing/mocks';
import { RegisterPage } from './register.page';

describe('RegisterPage', () => {
  let component: RegisterPage;
  let fixture: ComponentFixture<RegisterPage>;
  let authService: ReturnType<typeof createAuthServiceMock>;
  let router: ReturnType<typeof createRouterMock>;

  beforeEach(async () => {
    authService = createAuthServiceMock();
    router = createRouterMock();

    await TestBed.configureTestingModule({
      declarations: [RegisterPage, MockIonInputComponent],
      imports: [CommonModule, ReactiveFormsModule],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: Router, useValue: router },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(RegisterPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('initializes required email and six-character password validators', () => {
    expect(component.registrationForm.invalid).toBe(true);
    expect(component.registrationForm.controls['username'].hasError('required')).toBe(true);
    expect(component.registrationForm.controls['password'].hasError('required')).toBe(true);

    component.registrationForm.controls['username'].setValue('invalid');
    component.registrationForm.controls['password'].setValue('12345');
    expect(component.registrationForm.controls['username'].hasError('email')).toBe(true);
    expect(component.registrationForm.controls['password'].hasError('minlength')).toBe(true);
    expect(fixture.nativeElement.querySelector('ion-button[type="submit"]').disabled).toBe(true);
    expect(authService.registerUser).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('registers once and navigates to the existing recipe-list route', () => {
    const credentials = createCredentialsFormFixture({
      username: 'new-user@example.com',
      password: 'secret1',
    });
    component.registrationForm.setValue(credentials.getRawValue());

    component.submit();

    expect(authService.registerUser).toHaveBeenCalledOnce();
    expect(authService.registerUser).toHaveBeenCalledWith('new-user@example.com', 'secret1');
    expect(router.navigate).toHaveBeenCalledOnce();
    expect(router.navigate).toHaveBeenCalledWith(['tabs/recipies']);
  });

  it('preserves the current navigation behavior when registration does not report success', () => {
    const credentials = createCredentialsFormFixture();
    component.registrationForm.setValue(credentials.getRawValue());
    authService.registerUser.mockReturnValue(Promise.resolve(false));

    component.submit();

    expect(authService.registerUser).toHaveBeenCalledOnce();
    expect(router.navigate).toHaveBeenCalledWith(['tabs/recipies']);
  });
});
