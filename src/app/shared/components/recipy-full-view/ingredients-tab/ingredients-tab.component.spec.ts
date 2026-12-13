import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { DataMappingService } from 'src/app/services/data-mapping.service';
import { UserDataService } from 'src/app/services/user-data.service';
import { IngredientsTabComponent } from './ingredients-tab.component';
import {
  createDataMappingServiceMock,
  createRecipeDetailFixture,
  createUserDataServiceMock,
} from 'src/testing/mocks';

describe('IngredientsTabComponent', () => {
  let fixture: ComponentFixture<IngredientsTabComponent>;
  let component: IngredientsTabComponent;
  let mapping: ReturnType<typeof createDataMappingServiceMock>;
  let userData: ReturnType<typeof createUserDataServiceMock>;

  beforeEach(async () => {
    mapping = createDataMappingServiceMock();
    userData = createUserDataServiceMock();
    await TestBed.configureTestingModule({
      imports: [CommonModule, FormsModule],
      declarations: [IngredientsTabComponent],
      providers: [
        { provide: DataMappingService, useValue: mapping },
        { provide: UserDataService, useValue: userData },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
  });

  function createComponent(recipe = createRecipeDetailFixture()): void {
    fixture = TestBed.createComponent(IngredientsTabComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('recipy', recipe);
    fixture.detectChanges();
    fixture.detectChanges();
  }

  it('returns unique ingredient groups in first-seen order and renders grouped ingredients', () => {
    const recipe = createRecipeDetailFixture();
    createComponent(recipe);

    expect(component.getGroups()).toEqual(['Group B', 'Group A']);
    expect(component.$groups()).toEqual(['Group B', 'Group A']);
    expect(fixture.nativeElement.querySelectorAll('ion-item-group').length).toBe(2);
    expect(fixture.nativeElement.querySelectorAll('ion-item-group app-ingredient').length).toBe(4);
    expect(fixture.nativeElement.querySelectorAll('ion-list app-ingredient').length).toBe(0);
  });

  it('renders all ingredients together when the recipe is not configured for groups', () => {
    const recipe = createRecipeDetailFixture({ isSplitIntoGroups: false });
    createComponent(recipe);

    expect(component.$groups()).toEqual([]);
    expect(fixture.nativeElement.querySelectorAll('ion-list app-ingredient').length).toBe(5);
  });

  it('passes portions and ingredients to the coefficient calculator without changing input data', () => {
    const recipe = createRecipeDetailFixture();
    const originalIngredients = [...recipe.ingrediends];
    mapping.getCoeficient.mockReturnValue(2.5);
    createComponent(recipe);

    expect(component.coeficient()).toBe(2.5);
    expect(mapping.getCoeficient).toHaveBeenLastCalledWith(recipe.ingrediends, 4, 200, false);
    expect(recipe.ingrediends).toEqual(originalIngredients);
    expect(recipe.ingrediends[0]).toBe(originalIngredients[0]);
    expect(Number.isNaN(recipe.ingrediends[4].amount)).toBe(true);
    expect(recipe.ingrediends[3].amount).toBe(0);
  });

  it('emits updated portions and portion size and exits edit mode', () => {
    createComponent();
    const emitted: Array<{ portions: number; amountPerPortion: number }> = [];
    component.portionsChanged.subscribe(value => emitted.push(value));
    component.$isEditPortions.set(true);
    component.$portionsToServe.set(6);
    component.$portionSize.set(300);

    component.onPortionsChanged();

    expect(emitted).toEqual([{ portions: 6, amountPerPortion: 300 }]);
    expect(component.$isEditPortions()).toBe(false);
  });

  it('uses zero portions and portion size as the current base values when both inputs are zero', () => {
    fixture = TestBed.createComponent(IngredientsTabComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('recipy', createRecipeDetailFixture());
    fixture.componentRef.setInput('portions', 0);
    fixture.componentRef.setInput('amountPerPortion', 0);
    fixture.detectChanges();

    expect(component.$portionsToServe()).toBe(0);
    expect(component.$portionSize()).toBe(0);
    component.coeficient();
    expect(mapping.getCoeficient).toHaveBeenLastCalledWith(
      expect.any(Array),
      0,
      0,
      false,
    );
  });

  it('passes grouped and ungrouped ingredients through unchanged, including missing products', () => {
    const recipe = createRecipeDetailFixture();
    const serialized = recipe.ingrediends.map(ingredient => ({ ...ingredient }));
    createComponent(recipe);

    expect(recipe.ingrediends).toEqual(serialized);
    expect(recipe.ingrediends.some(ingredient => ingredient.product === 'missing-product')).toBe(true);
    expect(recipe.ingrediends.some(ingredient => ingredient.group === undefined)).toBe(true);
  });
});
