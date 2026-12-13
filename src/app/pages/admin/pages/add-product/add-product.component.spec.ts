import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ProductsService } from 'src/app/services/products.service';
import { createProductFixture, createProductsServiceMock } from 'src/testing/mocks';
import { AddProductComponent } from './add-product.component';

describe('AddProductComponent', () => {
  let component: AddProductComponent;
  let fixture: ComponentFixture<AddProductComponent>;
  let productsService: ReturnType<typeof createProductsServiceMock>;

  beforeEach(async () => {
    productsService = createProductsServiceMock();
    await TestBed.configureTestingModule({
      declarations: [AddProductComponent],
      providers: [{ provide: ProductsService, useValue: productsService }],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(AddProductComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('creates the page and exposes the cached sorted products', () => {
    const products = [
      createProductFixture({ id: 'flour', name: 'Flour' }),
      createProductFixture({ id: 'milk', name: 'Milk' }),
    ];
    productsService.sortedProducts.set(products);

    expect(component.$products()).toEqual(products);
    expect(productsService.loadProducts).not.toHaveBeenCalled();
    expect(productsService.addNewProduct).not.toHaveBeenCalled();
    expect(productsService.updateProduct).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('app-add-product-form')).not.toBeNull();
  });
});
