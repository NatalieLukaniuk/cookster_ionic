import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MeasuringUnit, ProductType } from 'src/app/models/recipies.models';
import {
  createDataMappingServiceMock,
  createProductFixture,
  createProductsServiceMock,
  createUserDataServiceMock,
} from 'src/testing/mocks';
import { DataMappingService } from 'src/app/services/data-mapping.service';
import { ProductsService } from 'src/app/services/products.service';
import { UserDataService } from 'src/app/services/user-data.service';
import { AddIngredientComponent } from './add-ingredient.component';

describe('AddIngredientComponent', () => {
  let component: AddIngredientComponent;
  let fixture: ComponentFixture<AddIngredientComponent>;
  let dataMapping: ReturnType<typeof createDataMappingServiceMock>;

  beforeEach(async () => {
    dataMapping = createDataMappingServiceMock();
    await TestBed.configureTestingModule({
      declarations: [AddIngredientComponent],
      providers: [
        { provide: DataMappingService, useValue: dataMapping },
        { provide: ProductsService, useValue: createProductsServiceMock() },
        { provide: UserDataService, useValue: createUserDataServiceMock() },
      ],
    })
      .overrideTemplate(AddIngredientComponent, '')
      .compileComponents();

    fixture = TestBed.createComponent(AddIngredientComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('initializes without a product and uses the default group', () => {
    expect(component.selectedProduct).toBeNull();
    expect(component.selectedgroup).toBe(component._groups[0]);
    expect(component.measuringUnitsOptions).toEqual([]);
    expect(component.isAddDisabled).toBe(true);
  });

  it('uses supplied groups and selects the first group', () => {
    component.groups = new Set(['Sauce', 'Garnish']);
    component.ngOnInit();

    expect(component._groups).toEqual(['Sauce', 'Garnish']);
    expect(component.selectedgroup).toBe('Sauce');
  });

  it('selects a product and provides its unit choices and unit label', () => {
    const product = createProductFixture({ type: ProductType.fluid });

    component.selectEvent(product);

    expect(component.selectedProduct).toBe(product);
    expect(component.measuringUnitsOptions).toContain(MeasuringUnit.ml);
    expect(component.getMeasuringUnitText(MeasuringUnit.gr)).toBeTruthy();
  });

  it('converts an entered amount, includes its group, emits, and clears inputs', () => {
    const product = createProductFixture();
    const autocomplete = {
      clearSearch: vi.fn(),
      autocomplete: { close: vi.fn() },
    };
    component.autocomplete = autocomplete;
    component.isSplitIntoGroups = true;
    component.selectedgroup = 'Sauce';
    component.selectEvent(product);
    component.quantity = '2.5';
    component.unit = MeasuringUnit.kg;
    const emitted = vi.fn();
    component.addNewIngredient.subscribe(emitted);
    dataMapping.transformToGr.mockReturnValue(2500);

    component.addIngredient();

    expect(dataMapping.transformToGr).toHaveBeenCalledWith(
      product.id,
      2.5,
      MeasuringUnit.kg,
    );
    expect(emitted).toHaveBeenCalledWith({
      product: product.id,
      ingredient: product.name,
      amount: 2500,
      defaultUnit: MeasuringUnit.kg,
      group: 'Sauce',
    });
    expect(component.selectedProduct).toBeNull();
    expect(component.quantity).toBe('');
    expect(component.unit).toBe(MeasuringUnit.gr);
    expect(autocomplete.clearSearch).toHaveBeenCalledOnce();
    expect(autocomplete.autocomplete.close).toHaveBeenCalledOnce();
  });

  it('does not add without a selected product and treats zero/invalid amounts as disabled', () => {
    const emitted = vi.fn();
    component.addNewIngredient.subscribe(emitted);
    component.quantity = '0';
    expect(component.isAddDisabled).toBe(true);
    component.quantity = 'not-a-number';
    expect(component.isAddDisabled).toBe(true);

    component.addIngredient();

    expect(emitted).not.toHaveBeenCalled();
  });

  it('allows a zero amount in the none unit and emits the converted value', () => {
    component.selectEvent(createProductFixture());
    component.quantity = '0';
    component.unit = MeasuringUnit.none;
    component.autocomplete = {
      clearSearch: vi.fn(),
      autocomplete: { close: vi.fn() },
    };
    const emitted = vi.fn();
    component.addNewIngredient.subscribe(emitted);

    expect(component.isAddDisabled).toBe(false);
    component.addIngredient();

    expect(dataMapping.transformToGr).toHaveBeenCalledWith(
      'product-1',
      0,
      MeasuringUnit.none,
    );
    expect(emitted).toHaveBeenCalledOnce();
  });

  it('accepts a selected product not present in the service product list', () => {
    const unknownProduct = createProductFixture({ id: 'unknown-product' });
    component.selectEvent(unknownProduct);
    component.quantity = '10';
    component.autocomplete = {
      clearSearch: vi.fn(),
      autocomplete: { close: vi.fn() },
    };
    const emitted = vi.fn();
    component.addNewIngredient.subscribe(emitted);

    component.addIngredient();

    expect(emitted).toHaveBeenCalledWith(expect.objectContaining({
      product: 'unknown-product',
      amount: 10,
    }));
  });

  it('delegates new-product requests', () => {
    const emitted = vi.fn();
    component.onAddProduct.subscribe(emitted);

    component.addNewProduct();

    expect(emitted).toHaveBeenCalledOnce();
  });
});
