import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RecipiesService } from 'src/app/services/recipies.service';
import { UiService } from 'src/app/services/ui.service';
import {
  createRecipiesServiceMock,
  createRecipeFixture,
  createUiServiceMock,
} from 'src/testing/mocks';
import { EditRecipyComponent } from './edit-recipy.component';

describe('EditRecipyComponent', () => {
  let fixture: ComponentFixture<EditRecipyComponent>;
  let recipiesService: ReturnType<typeof createRecipiesServiceMock>;

  beforeEach(async () => {
    recipiesService = createRecipiesServiceMock();

    await TestBed.configureTestingModule({
      declarations: [EditRecipyComponent],
      providers: [
        { provide: RecipiesService, useValue: recipiesService },
        { provide: UiService, useValue: createUiServiceMock() },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
  });

  afterEach(() => {
    fixture?.destroy();
    window.history.replaceState({}, '', '/');
  });

  function mountAt(path: string): EditRecipyComponent {
    window.history.replaceState({}, '', path);
    fixture = TestBed.createComponent(EditRecipyComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  it('loads the current recipe whose ID is the final path segment', () => {
    const recipe = createRecipeFixture({ id: 'existing-id', name: 'Existing recipe' });
    recipiesService.setRecipies([recipe]);

    const component = mountAt('/tabs/recipies/edit/existing-id');

    expect(component.$recipyId()).toBe('existing-id');
    expect(component.$recipy()).toMatchObject({ id: 'existing-id', name: 'Existing recipe' });
  });

  it('returns no recipe when the route has no ID or the current recipe is missing', () => {
    recipiesService.setRecipies([createRecipeFixture({ id: 'another-id' })]);
    const missingRecipe = mountAt('/tabs/recipies/edit/not-found');

    expect(missingRecipe.$recipy()).toBeNull();

    const missingId = mountAt('/tabs/recipies/edit/');
    expect(missingId.$recipyId()).toBe('');
    expect(missingId.$recipy()).toBeNull();
  });

  it('sorts the selected recipe ingredients by descending amount for editing', () => {
    const recipe = createRecipeFixture({
      id: 'sorted-recipe',
      ingrediends: [
        { product: 'small', amount: 10, defaultUnit: 1 },
        { product: 'large', amount: 100, defaultUnit: 1 },
        { product: 'medium', amount: 50, defaultUnit: 1 },
      ],
    });
    recipiesService.setRecipies([recipe]);

    const component = mountAt('/tabs/recipies/edit/sorted-recipe');

    expect(component.$recipy()?.ingrediends.map(ingredient => ingredient.amount)).toEqual([
      100, 50, 10,
    ]);
  });

  it('does not save or update a recipe merely by rendering the edit page', () => {
    recipiesService.setRecipies([createRecipeFixture({ id: 'render-only' })]);

    mountAt('/tabs/recipies/edit/render-only');

    expect(recipiesService.updateRecipy).not.toHaveBeenCalled();
    expect(recipiesService.addNewRecipy).not.toHaveBeenCalled();
  });
});
