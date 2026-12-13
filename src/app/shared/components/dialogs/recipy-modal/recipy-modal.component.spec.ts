import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  createIngredientFixture,
  createModalControllerMock,
  createRecipeFixture,
  createRecipiesServiceMock,
  createUiServiceMock,
} from 'src/testing/mocks';
import { RecipiesService } from 'src/app/services/recipies.service';
import { UiService } from 'src/app/services/ui.service';
import { RecipyModalComponent } from './recipy-modal.component';
import { ModalController } from '@ionic/angular';

vi.mock('@ionic/angular', () => ({
  ModalController: class ModalController {},
}));

vi.mock('src/app/services/dialogs.service', () => ({
  ModalType: { ViewRecipy: 0, EditRecipy: 1 },
}));

describe('RecipyModalComponent', () => {
  let component: RecipyModalComponent;
  let fixture: ComponentFixture<RecipyModalComponent>;
  let recipiesService: ReturnType<typeof createRecipiesServiceMock>;
  let modalController: ReturnType<typeof createModalControllerMock>;

  beforeEach(async () => {
    recipiesService = createRecipiesServiceMock();
    modalController = createModalControllerMock();
    const recipe = createRecipeFixture({
      ingrediends: [
        createIngredientFixture({ product: 'lower', amount: 50 }),
        createIngredientFixture({ product: 'higher', amount: 200 }),
      ],
    });
    recipiesService.recipies.set([recipe]);
    await TestBed.configureTestingModule({
      declarations: [RecipyModalComponent],
      providers: [
        { provide: RecipiesService, useValue: recipiesService },
        { provide: UiService, useValue: createUiServiceMock() },
        { provide: ModalController, useValue: modalController },
      ],
    })
      .overrideTemplate(RecipyModalComponent, '')
      .compileComponents();

    fixture = TestBed.createComponent(RecipyModalComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('data', { recipyId: recipe.id });
    fixture.detectChanges();
  });

  it('initializes the selected recipe state and service dependencies', () => {
    expect(component.$recipy()?.id).toBe('recipe-1');
    expect(component.$recipy()?.ingrediends.map(ingredient => ingredient.amount)).toEqual([200, 50]);
    expect(component.isView()).toBe(true);
    expect(component.uiService).toBeTruthy();
    expect(component.recipiesService).toBe(recipiesService);
  });

  it('returns null when the requested recipe is absent', () => {
    fixture.componentRef.setInput('data', { recipyId: 'missing-recipe' });
    fixture.detectChanges();

    expect(component.$recipy()).toBeNull();
  });

  it('closes once with cancel role and null data without saving, deleting, or mutating recipe data', async () => {
    const serviceRecipe = recipiesService.recipies()[0];
    const originalIngredients = serviceRecipe.ingrediends.map(ingredient => ({ ...ingredient }));

    await component.close();

    expect(modalController.dismiss).toHaveBeenCalledOnce();
    expect(modalController.dismiss).toHaveBeenCalledWith(null, 'cancel');
    expect(recipiesService.addNewRecipy).not.toHaveBeenCalled();
    expect(recipiesService.updateRecipy).not.toHaveBeenCalled();
    expect(serviceRecipe.ingrediends).toEqual(originalIngredients);
    expect(serviceRecipe.ingrediends.map(ingredient => ingredient.amount)).toEqual([50, 200]);
  });

  it('keeps recipe state unchanged when closing a view modal', async () => {
    const originalName = component.$recipy()?.name;

    await component.close();

    expect(component.$recipy()?.name).toBe(originalName);
    expect(modalController.dismiss).toHaveBeenCalledOnce();
  });
});
