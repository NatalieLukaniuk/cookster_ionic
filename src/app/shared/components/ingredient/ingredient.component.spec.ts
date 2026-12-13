/* tslint:disable:no-unused-variable */
import { CommonModule } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA, Pipe, PipeTransform } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { MeasuringUnit, ProductType } from 'src/app/models/recipies.models';
import { DataMappingService } from 'src/app/services/data-mapping.service';
import { ProductsService } from 'src/app/services/products.service';
import {
  createDataMappingServiceMock,
  createIngredientFixture,
  createProductFixture,
  createProductsServiceMock,
} from 'src/testing/mocks';
import { IngredientComponent, ItemOptionActions } from './ingredient.component';

@Pipe({ name: 'convertToSelectedUnit' })
class ConvertToSelectedUnitStubPipe implements PipeTransform {
  transform(value: number, ..._args: unknown[]): number { return value; }
}

@Pipe({ name: 'normalizeDisplayedAmount' })
class NormalizeDisplayedAmountStubPipe implements PipeTransform {
  transform(value: number): number { return value; }
}

describe('IngredientComponent', () => {
  let fixture: ComponentFixture<IngredientComponent>;
  let component: IngredientComponent;
  let products: ReturnType<typeof createProductsServiceMock>;
  let mapping: ReturnType<typeof createDataMappingServiceMock>;

  const createComponent = (defaultUnit = MeasuringUnit.gr) => {
    fixture = TestBed.createComponent(IngredientComponent);
    fixture.componentRef.setInput('ingredient', createIngredientFixture({ defaultUnit }));
    fixture.componentRef.setInput('coefficient', 1);
    fixture.detectChanges();
    component = fixture.componentInstance;
  };

  beforeEach(async () => {
    products = createProductsServiceMock();
    products.products.set([createProductFixture({ id: 'product-1', type: ProductType.fluid })]);
    mapping = createDataMappingServiceMock();

    await TestBed.configureTestingModule({
      declarations: [
        IngredientComponent,
        ConvertToSelectedUnitStubPipe,
        NormalizeDisplayedAmountStubPipe,
      ],
      imports: [CommonModule],
      providers: [
        { provide: ProductsService, useValue: products },
        { provide: DataMappingService, useValue: mapping },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
  });

  it.each([
    [MeasuringUnit.oz, ProductType.fluid, MeasuringUnit.gr],
    [MeasuringUnit.lb, ProductType.fluid, MeasuringUnit.gr],
    [MeasuringUnit.us_cup, ProductType.fluid, MeasuringUnit.ml],
    [MeasuringUnit.us_cup, ProductType.hardItem, MeasuringUnit.gr],
    [MeasuringUnit.tableSpoon, ProductType.fluid, MeasuringUnit.tableSpoon],
    [MeasuringUnit.none, ProductType.fluid, MeasuringUnit.none],
  ] as const)('normalizes input unit %s for product type %s to %s', (unit, type, expected) => {
    mapping.getIngredientType.mockImplementation(() => type);
    createComponent(unit);

    expect(component.measuringUnit).toBe(expected);
  });

  it('uses only locally supported units for every product category', () => {
    createComponent();
    const foreign = new Set([
      MeasuringUnit.us_cup, MeasuringUnit.oz, MeasuringUnit.lb, MeasuringUnit.cl, MeasuringUnit.none,
    ]);

    for (const type of [
      ProductType.fluid, ProductType.hardItem, ProductType.herb, ProductType.spice,
      ProductType.granular, ProductType.hardHomogenious,
    ]) {
      products.products.set([createProductFixture({ id: 'product-1', type })]);
      expect(component.$measurementUnits().every(unit => !foreign.has(unit))).toBe(true);
      expect(component.$measurementUnits().length).toBeGreaterThan(0);
    }
  });

  it('falls back to hard-item behavior when the product is missing', () => {
    products.products.set([]);
    createComponent();

    expect(component.$productType()).toBe(ProductType.hardItem);
    expect(component.$measurementUnits()).toEqual([MeasuringUnit.gr, MeasuringUnit.kg, MeasuringUnit.item]);
  });

  it('returns exact unit and ingredient text from the mapping service', () => {
    mapping.getIngredientText.mockReturnValue('Mapped ingredient with a very long compact-card label');
    createComponent(MeasuringUnit.none);

    expect(component.getUnitText(MeasuringUnit.tableSpoon)).toBe('ст.л.');
    expect(component.getIngredientText(component.ingredient())).toBe(
      'Mapped ingredient with a very long compact-card label',
    );
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('за смаком');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Mapped ingredient with a very long compact-card label');
  });

  it('changes the local display unit without mutating the ingredient input', () => {
    createComponent();
    const original = structuredClone(component.ingredient());

    component.unitChanged({ detail: { value: MeasuringUnit.ml } });

    expect(component.measuringUnit).toBe(MeasuringUnit.ml);
    expect(component.ingredient()).toEqual(original);
  });

  it('emits the exact option payload identity for start and end actions', () => {
    const emitted = vi.fn();
    createComponent();
    component.emitEvent.subscribe(emitted);
    component.onOptionClicked(ItemOptionActions.Edit);
    component.onOptionClicked(ItemOptionActions.DeleteWithConfirmation);

    expect(emitted.mock.calls.map(call => call[0])).toEqual([
      ItemOptionActions.Edit,
      ItemOptionActions.DeleteWithConfirmation,
    ]);
  });

  it('wires both sliding option sides to the matching action', () => {
    createComponent();
    fixture.componentRef.setInput('startOptions', [
      { name: 'Move', color: 'primary', action: ItemOptionActions.Move },
    ]);
    fixture.componentRef.setInput('endOptions', [
      { name: 'Delete', color: 'danger', action: ItemOptionActions.Delete },
    ]);
    const emitted = vi.fn();
    component.emitEvent.subscribe(emitted);
    fixture.detectChanges();

    const options = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('ion-item-option')) as HTMLElement[];
    expect(options).toHaveLength(2);
    options[0].click();
    options[1].click();

    expect(emitted.mock.calls.map(call => call[0])).toEqual([
      ItemOptionActions.Move,
      ItemOptionActions.Delete,
    ]);
  });
});
