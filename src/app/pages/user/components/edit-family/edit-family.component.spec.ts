import { CommonModule } from '@angular/common';
import { Component, CUSTOM_ELEMENTS_SCHEMA, forwardRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@ionic/angular', () => ({ IonModal: class IonModal {} }));

import { IonModal } from '@ionic/angular';
import { FamilyMember } from 'src/app/models/auth.models';
import {
  createDataMappingServiceMock,
  createFamilyMemberFixture,
  createIonModalMock,
  createProductFixture,
  createProductsServiceMock,
  createUserDataServiceMock,
  createUserFixture,
} from 'src/testing/mocks';
import { DataMappingService } from 'src/app/services/data-mapping.service';
import { ProductsService } from 'src/app/services/products.service';
import { UserDataService } from 'src/app/services/user-data.service';
import { EditFamilyComponent } from './edit-family.component';

@Component({
  selector: 'ion-input',
  template: '',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SettingsIonInputStub), multi: true }],
})
class SettingsIonInputStub implements ControlValueAccessor {
  writeValue(_value: unknown): void {}
  registerOnChange(_change: (value: unknown) => void): void {}
  registerOnTouched(_touch: () => void): void {}
  setDisabledState(_isDisabled: boolean): void {}
}

describe('EditFamilyComponent', () => {
  let userData: ReturnType<typeof createUserDataServiceMock>;
  let productsService: ReturnType<typeof createProductsServiceMock>;
  let mapping: ReturnType<typeof createDataMappingServiceMock>;
  let component: EditFamilyComponent;

  beforeEach(async () => {
    vi.useFakeTimers();
    userData = createUserDataServiceMock();
    productsService = createProductsServiceMock();
    mapping = createDataMappingServiceMock();
    userData.currentUser.set(createUserFixture({
      family: [
        createFamilyMemberFixture({ id: 'family-1', portionSizePercentage: 100 }),
        createFamilyMemberFixture({ id: 'family-2', name: 'Sam', portionSizePercentage: 50 }),
      ],
    }));
    productsService.products.set([
      createProductFixture({ id: 'product-1', name: 'Apples' }),
      createProductFixture({ id: 'product-2', name: 'Pears' }),
    ]);

    await TestBed.configureTestingModule({
      imports: [CommonModule, FormsModule],
      declarations: [EditFamilyComponent, SettingsIonInputStub],
      providers: [
        { provide: UserDataService, useValue: userData },
        { provide: ProductsService, useValue: productsService },
        { provide: DataMappingService, useValue: mapping },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
    const fixture = TestBed.createComponent(EditFamilyComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(700);
    userData.updateFamily.mockClear();
  });

  afterEach(() => vi.useRealTimers());

  it('initializes the selected family member, portion percentage, and calculated sample', () => {
    expect(component.familyMembers).toHaveLength(2);
    expect(component.activeMember).toBe('family-1');
    expect(component.portionSizePercentage).toBe('100');

    let calculatedSize = 0;
    const subscription = component.calculatedPortionSize$.subscribe(value => calculatedSize = value);
    component.portionSizePercentage$.next(75);
    expect(calculatedSize).toBe(300);
    subscription.unsubscribe();
  });

  it('debounces portion changes and saves only the latest non-zero percentage', async () => {
    component.onPortionSizePercentageChange('125');
    await vi.advanceTimersByTimeAsync(699);
    expect(userData.updateFamily).not.toHaveBeenCalled();

    component.onPortionSizePercentageChange('150');
    await vi.advanceTimersByTimeAsync(700);
    expect(userData.updateFamily).toHaveBeenCalledOnce();
    expect(userData.userFamily()[0].portionSizePercentage).toBe(150);

    userData.updateFamily.mockClear();
    component.onPortionSizePercentageChange('0');
    await vi.advanceTimersByTimeAsync(700);
    expect(userData.updateFamily).not.toHaveBeenCalled();
  });

  it('adds a new member, resets the input, and dismisses the add-member modal', () => {
    const modal = createIonModalMock();
    component.newMemberModal = modal as unknown as IonModal;
    component.newMember = 'Taylor';

    component.addNewMember();

    expect(userData.updateFamily).toHaveBeenCalledOnce();
    const updatedFamily = userData.updateFamily.mock.calls[0][0];
    expect(updatedFamily).toHaveLength(3);
    expect(updatedFamily[2].name).toBe('Taylor');
    expect(component.newMember).toBe('');
    expect(modal.dismiss).toHaveBeenCalledOnce();
  });

  it('toggles product preferences and filters already-selected product ids', () => {
    const familyMember = component.familyMembers[0];
    const apple = createProductFixture({ id: 'product-1', name: 'Apples' });
    component.products = [
      apple,
      createProductFixture({ id: 'product-2', name: 'Pears' }),
    ];

    expect(component.getFilteredProducts('like', familyMember.id).map(product => product.id))
      .toEqual(['product-1', 'product-2']);

    component.onProductCheck(apple, 'like', familyMember.id);
    expect(familyMember.like).toEqual(['product-1']);
    expect(component.getFilteredProducts('like', familyMember.id).map(product => product.id))
      .toEqual(['product-2']);

    component.onProductCheck(apple, 'like', familyMember.id);
    expect(familyMember.like).toEqual([]);
    expect(userData.updateFamily).toHaveBeenCalledTimes(2);
  });

  it('looks up product text and switches the active tab to its saved percentage', () => {
    mapping.getProductNameById.mockReturnValue('Mapped apple');
    const product = createProductFixture({ id: 'product-1' });
    expect(component.getProductText(product)).toBe('Mapped apple');
    expect(mapping.getProductNameById).toHaveBeenCalledWith('product-1');

    component.onTabChange({ detail: { value: 'family-2' } });
    expect(component.activeMember).toBe('family-2');
    expect(component.portionSizePercentage).toBe('50');
    expect(component.portionSizePercentage$.value).toBe(50);
  });

  it('cancels a pending portion write when destroyed', async () => {
    component.onPortionSizePercentageChange('135');
    component.ngOnDestroy();
    await vi.advanceTimersByTimeAsync(700);

    expect(userData.updateFamily).not.toHaveBeenCalled();
  });

  it('supports members without a configured percentage as a blank value', async () => {
    const family: FamilyMember[] = [createFamilyMemberFixture({ portionSizePercentage: null })];
    userData.currentUser.set(createUserFixture({ family }));
    const fixture = TestBed.createComponent(EditFamilyComponent);
    fixture.detectChanges();

    expect(fixture.componentInstance.portionSizePercentage).toBe('');
    fixture.destroy();
  });
});
