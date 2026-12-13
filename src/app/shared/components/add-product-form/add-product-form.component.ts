import { Component, EventEmitter, inject, OnInit, Output } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';

import { MeasuringUnit, MeasuringUnitOptions, MeasuringUnitText, ProductTypeOptions, ProductTypeText } from 'src/app/models/recipies.models';

import { ProductsService } from 'src/app/services/products.service';
import { UiService } from 'src/app/services/ui.service';


@Component({
  selector: 'app-add-product-form',
  templateUrl: './add-product-form.component.html',
  styleUrls: ['./add-product-form.component.scss']
})
export class AddProductFormComponent implements OnInit {
  uiService = inject(UiService);
  productsService = inject(ProductsService)

  productForm!: UntypedFormGroup;

  @Output() productAdded = new EventEmitter<void>();

  isSubmitting = false;

  ngOnInit(): void {
    this.initForm();
  }

  initForm() {
    this.productForm = new UntypedFormGroup({
      name: new UntypedFormControl('', Validators.required),
      density: new UntypedFormControl('', Validators.required),
      grInOneItem: new UntypedFormControl('', Validators.required),
      calories: new UntypedFormControl('', Validators.required),
      defaultUnit: new UntypedFormControl('', Validators.required),
      type: new UntypedFormControl('', Validators.required),
      sizeChangeCoef: new UntypedFormControl('', Validators.required),
    });
  }

  async submit(): Promise<void> {
    if (this.productForm.invalid || this.isSubmitting) return;

    const productToAdd = {
      name: this.productForm.controls['name'].value,
      density: +this.productForm.controls['density'].value,
      calories: +this.productForm.controls['calories'].value,
      defaultUnit: this.productForm.controls['defaultUnit'].value,
      type: this.productForm.controls['type'].value,
      sizeChangeCoef: +this.productForm.controls['sizeChangeCoef'].value,
      grInOneItem: +this.productForm.controls['grInOneItem'].value
    };

    this.isSubmitting = true;
    try {
      const persistence = this.productsService.addNewProduct(productToAdd) as unknown;
      await Promise.resolve(persistence);
      this.clearForm();
    } finally {
      this.isSubmitting = false;
    }
  }

  clearForm() {
    this.initForm();
    this.productAdded.emit();
  }

  get measuringUnits(): MeasuringUnit[] {
    return MeasuringUnitOptions;
  }

  getMeasuringUnitText(unit: MeasuringUnit) {
    return MeasuringUnitText[unit];
  }

  get productTypes() {
    return ProductTypeOptions;
  }

  getProductTypeText(type: number) {
    return ProductTypeText[type];
  }
}
