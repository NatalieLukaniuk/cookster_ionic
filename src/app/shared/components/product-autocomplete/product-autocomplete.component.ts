import { MeasuringUnit, Product, ProductType } from 'src/app/models/recipies.models';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ViewChild,
} from '@angular/core';

interface AutocompleteControl {
  clear(): void;
}

@Component({
  selector: 'app-product-autocomplete',
  templateUrl: './product-autocomplete.component.html',
  styleUrls: ['./product-autocomplete.component.scss'],
})
export class ProductAutocompleteComponent implements OnChanges {
  @Input() products: Product[] = [];
  @Input() isAddNewProductEnabled = false;
  @Input() addNewProductAsOther = false;

  @Output() productSelected = new EventEmitter<Product>();
  @Output() onAddProduct = new EventEmitter<void>();

  keyword = 'name';
  selectedProduct: Product | null = null;
  initialValue: Product | null = null;
  presentingElement: Element | undefined | null;
  isSelected = false;
  productsToDisplay: Product[] = [];

  @ViewChild('autocomplete') autocomplete?: AutocompleteControl;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['products'] || changes['addNewProductAsOther']) {
      this.productsToDisplay = [...(this.products ?? [])];
      if (this.addNewProductAsOther) {
        this.productsToDisplay.push(this.createOtherProduct());
      }

      if (this.initialValue) {
        const refreshed = this.productsToDisplay.find(product => product.id === this.initialValue?.id);
        if (refreshed) {
          this.initialValue = refreshed;
        } else {
          this.onClearSearch();
        }
      }
    }
  }

  setSelected(productId: string): void {
    this.initialValue = this.productsToDisplay.find(product => product.id === productId) ?? null;
  }

  selectEvent(item: Product): void {
    this.isSelected = true;
    this.selectedProduct = item;
    this.productSelected.emit(item);
  }

  onClearSearch(): void {
    this.isSelected = false;
    this.selectedProduct = null;
    this.initialValue = null;
  }

  clearSearch(): void {
    this.onClearSearch();
    this.autocomplete?.clear();
  }

  addNewProduct(): void {
    this.onAddProduct.emit();
  }

  onAddAsOther(): void {
    const other = this.createOtherProduct();
    this.isSelected = true;
    this.selectedProduct = other;
    this.productSelected.emit(other);
  }

  private createOtherProduct(): Product {
    return {
      name: 'Інше',
      id: 'other',
      density: 1,
      calories: 0,
      defaultUnit: MeasuringUnit.gr,
      type: ProductType.hardItem,
      sizeChangeCoef: 1,
    };
  }
}
