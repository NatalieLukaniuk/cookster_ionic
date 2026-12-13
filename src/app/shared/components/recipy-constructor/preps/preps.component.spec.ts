import { ComponentFixture, TestBed } from '@angular/core/testing';
import { createDataMappingServiceMock, createIngredientFixture } from 'src/testing/mocks';
import { DataMappingService } from 'src/app/services/data-mapping.service';
import { PrepsComponent } from './preps.component';

describe('PrepsComponent', () => {
  let component: PrepsComponent;
  let fixture: ComponentFixture<PrepsComponent>;
  let dataMapping: ReturnType<typeof createDataMappingServiceMock>;

  beforeEach(async () => {
    dataMapping = createDataMappingServiceMock();
    await TestBed.configureTestingModule({
      declarations: [PrepsComponent],
      providers: [{ provide: DataMappingService, useValue: dataMapping }],
    })
      .overrideTemplate(PrepsComponent, '')
      .compileComponents();

    fixture = TestBed.createComponent(PrepsComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('ingredients', []);
    fixture.detectChanges();
  });

  it('maps all ingredient preparations into ingredient/description pairs', () => {
    const preparedIngredient = createIngredientFixture({ prep: ['Dice', 'Roast'] });
    const plainIngredient = createIngredientFixture({ product: 'product-2' });
    fixture.componentRef.setInput('ingredients', [preparedIngredient, plainIngredient]);
    fixture.detectChanges();

    expect(component.preps).toEqual([
      { ingredient: preparedIngredient, description: 'Dice' },
      { ingredient: preparedIngredient, description: 'Roast' },
    ]);
    expect(component.getIngredient(preparedIngredient.product)).toBe('Product');
    expect(dataMapping.getProductNameById).toHaveBeenCalledWith(preparedIngredient.product);
  });

  it('preserves empty and duplicate preparation values', () => {
    const ingredient = createIngredientFixture({ prep: ['', 'Chop', 'Chop'] });
    fixture.componentRef.setInput('ingredients', [ingredient]);
    fixture.detectChanges();

    expect(component.preps.map(prep => prep.description)).toEqual(['', 'Chop', 'Chop']);
  });

  it('rebuilds the prep list without changing the source ingredient preparation array', () => {
    const sourcePreps = ['Peel'];
    const ingredient = createIngredientFixture({ prep: sourcePreps });
    fixture.componentRef.setInput('ingredients', [ingredient]);
    fixture.detectChanges();

    component.getPreps();

    expect(component.preps).not.toBe(sourcePreps);
    expect(sourcePreps).toEqual(['Peel']);
  });

  it('emits deletion of the selected preparation without mutating ingredients', () => {
    const ingredient = createIngredientFixture({ prep: ['Slice'] });
    const prep = { ingredient, description: 'Slice' };
    const emitted = vi.fn();
    component.deletePrep.subscribe(emitted);

    component.onDeletePrep(prep);

    expect(emitted).toHaveBeenCalledWith(prep);
    expect(ingredient.prep).toEqual(['Slice']);
  });

  it('maps selected ingredient and current text into add, then clears the entry', () => {
    const ingredient = createIngredientFixture();
    const emitted = vi.fn();
    component.addPrep.subscribe(emitted);
    component.selectedIngred = ingredient;
    component.newPrep = 'Grate';

    component.add();

    expect(emitted).toHaveBeenCalledWith({ ingredient, description: 'Grate' });
    expect(component.newPrep).toBe('');
    expect(component.selectedIngred).toBeUndefined();
  });

  it('clears entered text even when no ingredient was selected', () => {
    const emitted = vi.fn();
    component.addPrep.subscribe(emitted);
    component.newPrep = 'Discarded text';

    component.add();

    expect(emitted).not.toHaveBeenCalled();
    expect(component.newPrep).toBe('');
    expect(component.selectedIngred).toBeUndefined();
  });

  it('uses the ion-select value from the selection event', () => {
    const ingredient = createIngredientFixture();

    component.ingredSelected({ detail: { value: ingredient } });

    expect(component.selectedIngred).toBe(ingredient);
  });
});
