import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DishType, MeasuringUnit } from 'src/app/models/recipies.models';
import {
  createDataMappingServiceMock,
  createDraftRecipeFixture,
  createIngredientFixture,
  createItemReorderEventFixture,
  createPreparationStepFixture,
  createRecipeFixture,
  createRecipiesServiceMock,
  createUserDataServiceMock,
  createUserFixture,
  createUploadedFileResultFixture,
} from 'src/testing/mocks';
import { DataMappingService } from 'src/app/services/data-mapping.service';
import { RecipiesService } from 'src/app/services/recipies.service';
import { UserDataService } from 'src/app/services/user-data.service';
import { RecipyConstructorComponent } from './recipy-constructor.component';
import { Subject, of } from 'rxjs';
import { Recipy } from 'src/app/models/recipies.models';

describe('RecipyConstructorComponent', () => {
  let component: RecipyConstructorComponent;
  let fixture: ComponentFixture<RecipyConstructorComponent>;
  let dataMapping: ReturnType<typeof createDataMappingServiceMock>;
  let recipiesService: ReturnType<typeof createRecipiesServiceMock>;
  let userDataService: ReturnType<typeof createUserDataServiceMock>;

  beforeEach(async () => {
    dataMapping = createDataMappingServiceMock();
    recipiesService = createRecipiesServiceMock();
    userDataService = createUserDataServiceMock();
    userDataService.currentUser.set(createUserFixture());
    await TestBed.configureTestingModule({
      declarations: [RecipyConstructorComponent],
      providers: [
        { provide: DataMappingService, useValue: dataMapping },
        { provide: RecipiesService, useValue: recipiesService },
        { provide: UserDataService, useValue: userDataService },
      ],
    })
      .overrideTemplate(RecipyConstructorComponent, '')
      .compileComponents();

    fixture = TestBed.createComponent(RecipyConstructorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('initializes default form state and mandatory tag choices', () => {
    expect(component.recipyName).toBe('');
    expect(component.currentTab).toBe('info');
    expect(component.tags).toContain(DishType['десерти']);
    expect(component.isReadyToPublish).toBe(false);
  });

  it('patches all populated fields from a saved draft', () => {
    const ingredient = createIngredientFixture({ group: 'Sauce', prep: ['Chop'] });
    const step = createPreparationStepFixture({ description: 'Simmer' });
    const draft = createDraftRecipeFixture({
      name: 'Draft recipe',
      ingrediends: [ingredient],
      steps: [step],
      type: [DishType['десерти']],
      source: 'Cookbook',
      photo: createUploadedFileResultFixture(),
      portionSize: 350,
      isSplitIntoGroups: true,
      isBaseRecipy: true,
    });
    fixture.componentRef.setInput('recipyToPatch', draft);
    fixture.componentRef.setInput('recipyToPatchOrder', 1);
    fixture.detectChanges();

    expect(component.recipyName).toBe('Draft recipe');
    expect(component.ingredients).toEqual([ingredient]);
    expect(component.steps).toEqual([step]);
    expect(component.selectedTags).toEqual([DishType['десерти']]);
    expect(component.recipySource).toBe('Cookbook');
    expect(component.photo).toBe(createUploadedFileResultFixture());
    expect(component.portionSize).toBe('350');
    expect(component.isSplitIntoGroups).toBe(true);
    expect(component.isBaseRecipy).toBe(true);
    expect(component.isPublished).toBe(false);
    expect(component.isSavedDraft).toBe(true);
  });

  it('patches a published recipe and collects an update retaining its id', () => {
    const recipe = createRecipeFixture({
      id: 'published-1',
      name: 'Published recipe',
      source: 'Website',
      portionSize: 200,
    });
    fixture.componentRef.setInput('recipyToPatch', recipe);
    fixture.detectChanges();
    component.recipyName = 'Edited recipe';
    component.portionSize = '425';

    const updated = component.collectDataExistingRecipy();

    expect(component.isPublished).toBe(true);
    expect(component.recipyName).toBe('Edited recipe');
    expect(updated).toMatchObject({
      id: 'published-1',
      name: 'Edited recipe',
      portionSize: 425,
      editedBy: 'test@example.com',
    });
  });

  it('handles form controls, tags, split/base toggles, and mandatory readiness', () => {
    const ingredient = createIngredientFixture({ group: 'Main' });
    component.recipyName = 'Soup';
    component.portionSize = '250';
    component.ingredients = [ingredient];
    component.steps = [createPreparationStepFixture()];
    component.onTabChange({ detail: { value: 'ingredients' } });
    component.onSplitChange({ detail: { checked: true } });
    component.onBaseChange({ detail: { checked: true } });
    component.onTagClicked(DishType['десерти']);

    expect(component.currentTab).toBe('ingredients');
    expect(component.isSplitIntoGroups).toBe(true);
    expect(component.isBaseRecipy).toBe(true);
    expect(component.selectedTags).toEqual([DishType['десерти']]);
    expect(component.isReadyToPublish).toBe(true);
    expect(component.groups).toEqual(new Set(['Main']));

    component.onTagClicked(DishType['десерти']);
    expect(component.selectedTags).toEqual([]);
  });

  it('adds/deletes ingredients and steps, reorders steps, and edits preparations', () => {
    const firstIngredient = createIngredientFixture({ prep: ['Peel'] });
    const secondIngredient = createIngredientFixture({ product: 'product-2', amount: 50 });
    const firstStep = createPreparationStepFixture({ description: 'First' });
    const secondStep = createPreparationStepFixture({ description: 'Second' });
    component.onAddIngredient(firstIngredient);
    component.onAddIngredient(secondIngredient);
    component.onAddNewStep(firstStep);
    component.onAddNewStep(secondStep);

    const reorderEvent = createItemReorderEventFixture(0, 1);
    component.handleReorder(reorderEvent);
    expect(reorderEvent.detail.complete).toHaveBeenCalledOnce();
    expect(component.steps.map(step => step.description)).toEqual(['Second', 'First']);

    component.onAddPrep({ ingredient: firstIngredient, description: 'Dice' });
    expect(firstIngredient.prep).toEqual(['Peel', 'Dice']);
    component.onDeletePrep({ ingredient: firstIngredient, description: 'Peel' });
    expect(firstIngredient.prep).toEqual(['Dice']);

    component.onDeleteIngr(1);
    component.onDeleteStep(firstStep);
    expect(component.ingredients).toEqual([firstIngredient]);
    expect(component.steps).toEqual([secondStep]);
  });

  it('updates photo URL and calculates recommended portion from ingredient totals', () => {
    const url = createUploadedFileResultFixture('uploaded.jpg');
    component.onFileUploaded(url);
    component.ingredients = [
      createIngredientFixture({ amount: 100 }),
      createIngredientFixture({ product: 'product-2', amount: 400 }),
    ];
    dataMapping.countRecipyTotalCalories.mockReturnValue(1000);

    component.getRecommendedPortion();

    expect(component.photo).toBe(url);
    expect(dataMapping.countRecipyTotalCalories).toHaveBeenCalledWith(component.ingredients);
    expect(component.portionSize).toBe('250');
  });

  it('collects a complete new-recipe/draft payload from current inputs', () => {
    component.recipyName = 'New recipe';
    component.ingredients = [createIngredientFixture()];
    component.steps = [createPreparationStepFixture()];
    component.selectedTags = [DishType['десерти']];
    component.isSplitIntoGroups = true;
    component.isBaseRecipy = true;
    component.recipySource = 'Family';
    component.photo = createUploadedFileResultFixture();
    component.portionSize = '300';

    expect(component.collectDataNewRecipyOrDraft()).toMatchObject({
      name: 'New recipe',
      author: 'test@example.com',
      ingrediends: component.ingredients,
      steps: component.steps,
      type: [DishType['десерти']],
      source: 'Family',
      photo: createUploadedFileResultFixture(),
      portionSize: 300,
      isSplitIntoGroups: true,
      isBaseRecipy: true,
      notApproved: true,
    });
  });

  it('saves new drafts and updates an existing draft by its order', () => {
    component.recipyName = 'New draft';
    component.saveDraft();
    expect(userDataService.addDraftRecipy).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'New draft' }),
    );

    const draft = createDraftRecipeFixture({ name: 'Saved draft', createdOn: 123 });
    fixture.componentRef.setInput('recipyToPatch', draft);
    fixture.componentRef.setInput('recipyToPatchOrder', 2);
    fixture.detectChanges();
    component.recipyName = 'Edited draft';
    component.saveEditedDraft();

    expect(userDataService.updateDraftRecipy).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Edited draft', createdOn: 123 }),
      2,
    );
  });

  it('matches an untargeted draft by trimmed name and preserves its created time', () => {
    userDataService.currentUser.set(createUserFixture({
      draftRecipies: [createDraftRecipeFixture({ name: 'Same name', createdOn: 456 })],
    }));
    component.recipyName = ' Same name ';

    component.saveEditedDraft();

    expect(userDataService.updateDraftRecipy).toHaveBeenCalledWith(
      expect.objectContaining({ name: ' Same name ', createdOn: 456 }),
      0,
    );
  });

  it('blocks duplicate publish submissions and keeps input after a failed write', () => {
    const response = new Subject<Recipy | null>();
    recipiesService.addNewRecipy.mockReturnValue(response.asObservable());
    component.recipyName = 'Offline recipe';

    component.saveNewRecipy();
    component.saveNewRecipy();
    expect(recipiesService.addNewRecipy).toHaveBeenCalledOnce();
    expect(component.isSubmitting).toBe(true);

    response.next(null);
    response.complete();

    expect(component.recipyName).toBe('Offline recipe');
    expect(component.isSubmitting).toBe(false);
  });

  it('resets after a successful publish and does not reset a failed recipe update', () => {
    component.recipyName = 'Saved recipe';
    recipiesService.addNewRecipy.mockReturnValue(of(createRecipeFixture()));
    component.saveNewRecipy();
    expect(component.recipyName).toBe('');

    const recipe = createRecipeFixture({ id: 'retained-recipe' });
    fixture.componentRef.setInput('recipyToPatch', recipe);
    fixture.detectChanges();
    component.recipyName = 'Still editable';
    recipiesService.updateRecipy.mockReturnValue(of(null));

    component.updateRecipy();

    expect(recipiesService.updateRecipy).toHaveBeenCalledOnce();
    expect(component.recipyName).toBe('Still editable');
  });

  it('resets all editable recipe state', () => {
    component.recipyName = 'Recipe';
    component.isSplitIntoGroups = true;
    component.selectedTags = [DishType['десерти']];
    component.recipySource = 'Source';
    component.isBaseRecipy = true;
    component.ingredients = [createIngredientFixture()];
    component.steps = [createPreparationStepFixture()];
    component.photo = 'image';
    component.portionSize = '200';

    component.reset();

    expect(component.recipyName).toBe('');
    expect(component.isSplitIntoGroups).toBe(false);
    expect(component.selectedTags).toEqual([]);
    expect(component.recipySource).toBe('');
    expect(component.isBaseRecipy).toBe(false);
    expect(component.ingredients).toEqual([]);
    expect(component.steps).toEqual([]);
    expect(component.photo).toBe('');
    expect(component.portionSize).toBe('');
  });

  it('unsubscribes the debounced draft effect on destruction', () => {
    fixture.destroy();

    expect(component.subscriptions.closed).toBe(true);
  });

  it('skips repatching when the incoming recipe value is equal to the previous value', () => {
    const recipe = createDraftRecipeFixture({ name: 'Unchanged draft' });
    const patchSpy = vi.spyOn(component, 'patchExistingRecipy');

    component.ngOnChanges({
      recipyToPatch: {
        previousValue: recipe,
        currentValue: recipe,
        firstChange: false,
        isFirstChange: () => false,
      },
    });

    expect(patchSpy).not.toHaveBeenCalled();
  });
});
