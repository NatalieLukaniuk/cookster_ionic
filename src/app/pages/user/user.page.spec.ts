import { CommonModule } from '@angular/common';
import { Component, CUSTOM_ELEMENTS_SCHEMA, forwardRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import { of } from 'rxjs';

vi.mock('@ionic/angular', () => ({ IonModal: class IonModal {} }));

import { IonModal } from '@ionic/angular';
import {
  createActivatedRouteMock,
  createDataMappingServiceMock,
  createFamilyMemberFixture,
  createIonModalMock,
  createRouterMock,
  createUserDataServiceMock,
  createUserFixture,
} from 'src/testing/mocks';
import { DataMappingService } from 'src/app/services/data-mapping.service';
import { UserDataService } from 'src/app/services/user-data.service';
import { UserPage } from './user.page';

@Component({
  selector: 'ion-segment',
  template: '',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SettingsIonSegmentStub), multi: true }],
})
class SettingsIonSegmentStub implements ControlValueAccessor {
  writeValue(_value: unknown): void {}
  registerOnChange(_change: (value: unknown) => void): void {}
  registerOnTouched(_touch: () => void): void {}
  setDisabledState(_isDisabled: boolean): void {}
}

describe('UserPage', () => {
  let userData: ReturnType<typeof createUserDataServiceMock>;
  let router: ReturnType<typeof createRouterMock>;
  let route: ReturnType<typeof createActivatedRouteMock>;
  let mapping: ReturnType<typeof createDataMappingServiceMock>;
  let component: UserPage;
  let fixture: ReturnType<typeof TestBed.createComponent<UserPage>>;

  beforeEach(async () => {
    userData = createUserDataServiceMock();
    router = createRouterMock();
    route = createActivatedRouteMock({ data: of({ section: 'user-settings' }) });
    mapping = createDataMappingServiceMock();
    await TestBed.configureTestingModule({
      imports: [CommonModule, FormsModule],
      declarations: [UserPage, SettingsIonSegmentStub],
      providers: [
        { provide: UserDataService, useValue: userData },
        { provide: Router, useValue: router },
        { provide: ActivatedRoute, useValue: route },
        { provide: DataMappingService, useValue: mapping },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
    fixture = TestBed.createComponent(UserPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('renders anonymous and cached authenticated user states from service signals', () => {
    expect(component.$isLoggedIn()).toBe(false);
    expect(fixture.nativeElement.querySelector('.user-header')).toBeNull();

    userData.currentUser.set(createUserFixture({
      email: 'settings@example.com',
      family: [createFamilyMemberFixture({ name: 'Alex' })],
    }));
    fixture.detectChanges();

    expect(component.$isLoggedIn()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('settings@example.com');
    expect(fixture.nativeElement.textContent).toContain('Alex');
  });

  it('exposes settings entry modal trigger and dismisses it through the Ionic modal reference', () => {
    expect(fixture.nativeElement.querySelector('ion-modal[trigger="user-settings-bottomsheet"]')).toBeTruthy();
    const modal = createIonModalMock();
    component.settingsModal = modal as unknown as IonModal;

    component.dismissSettingsModal();

    expect(modal.dismiss).toHaveBeenCalledOnce();
  });

  it('dismisses the settings modal and navigates relative to the active route', () => {
    const modal = createIonModalMock();
    component.settingsModal = modal as unknown as IonModal;

    component.goSettings('family-settings');

    expect(modal.dismiss).toHaveBeenCalledOnce();
    expect(router.navigate).toHaveBeenCalledWith(['family-settings'], { relativeTo: route });
    expect(route.data).toBeDefined();
  });

  it('uses the existing product text mapping lookup', () => {
    mapping.getProductNameById.mockReturnValue('Mapped product');

    expect(component.getProductText('product-42')).toBe('Mapped product');
    expect(mapping.getProductNameById).toHaveBeenCalledWith('product-42');
  });
});
