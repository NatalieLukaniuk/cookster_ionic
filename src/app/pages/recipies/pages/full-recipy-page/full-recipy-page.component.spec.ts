import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { throwError } from 'rxjs';
import { Role } from 'src/app/models/auth.models';
import { FullRecipyPageComponent } from './full-recipy-page.component';
import { RecipiesService } from 'src/app/services/recipies.service';
import { UiService } from 'src/app/services/ui.service';
import { UserDataService } from 'src/app/services/user-data.service';
import {
  createRecipeDetailFixture,
  createRecipiesServiceMock,
  createRouterMock,
  createTitleMock,
  createUiServiceMock,
  createUserDataServiceMock,
  createUserFixture,
} from 'src/testing/mocks';

describe('FullRecipyPageComponent', () => {
  let fixture: ComponentFixture<FullRecipyPageComponent>;
  let component: FullRecipyPageComponent;
  let recipies: ReturnType<typeof createRecipiesServiceMock>;
  let router: ReturnType<typeof createRouterMock>;
  let title: ReturnType<typeof createTitleMock>;
  let ui: ReturnType<typeof createUiServiceMock>;
  let userData: ReturnType<typeof createUserDataServiceMock>;

  const setPath = (path: string) => window.history.replaceState({}, '', path);

  beforeEach(async () => {
    setPath('/tabs/recipies/recipe-1');
    recipies = createRecipiesServiceMock();
    router = createRouterMock();
    title = createTitleMock();
    ui = createUiServiceMock();
    userData = createUserDataServiceMock();

    await TestBed.configureTestingModule({
      declarations: [FullRecipyPageComponent],
      providers: [
        { provide: RecipiesService, useValue: recipies },
        { provide: UserDataService, useValue: userData },
        { provide: UiService, useValue: ui },
        { provide: Router, useValue: router },
        { provide: Title, useValue: title },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
  });

  function createComponent(): void {
    fixture = TestBed.createComponent(FullRecipyPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  it('initializes the recipe ID from the current route and sorts ingredients by amount', () => {
    const recipe = createRecipeDetailFixture({
      id: 'recipe-1',
      ingrediends: [
        { product: 'small', amount: 10, defaultUnit: 1 },
        { product: 'large', amount: 100, defaultUnit: 1 },
      ],
    });
    recipies.recipies.set([recipe]);
    createComponent();

    expect(component.$recipyId()).toBe('recipe-1');
    expect(component.$recipy()?.ingrediends.map(item => item.amount)).toEqual([100, 10]);
    expect(recipe.ingrediends.map(item => item.amount)).toEqual([100, 10]);
    expect(title.setTitle).toHaveBeenCalledWith(recipe.name);
  });

  it('renders safely when the requested recipe is missing', () => {
    setPath('/tabs/recipies/does-not-exist');
    createComponent();

    expect(component.$recipyId()).toBe('does-not-exist');
    expect(component.$recipy()).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Test recipe');
  });

  it('navigates to edit using the recipe ID and restores the title on destroy', () => {
    recipies.recipies.set([createRecipeDetailFixture({ id: 'recipe-1' })]);
    createComponent();
    component.goEditRecipy();

    expect(router.navigate).toHaveBeenCalledWith(['tabs', 'recipies', 'edit-recipy', 'recipe-1']);
    fixture.destroy();
    expect(title.setTitle).toHaveBeenLastCalledWith('Cookster');
  });

  it('submits one approval update with notApproved cleared without locally mutating the recipe', () => {
    const recipe = createRecipeDetailFixture({ id: 'recipe-1', notApproved: true });
    recipies.recipies.set([recipe]);
    userData.setCurrentUser(createUserFixture({ role: Role.Admin }));
    createComponent();

    component.approveRecipy();

    expect(recipies.updateRecipy).toHaveBeenCalledTimes(1);
    expect(recipies.updateRecipy).toHaveBeenCalledWith(expect.objectContaining({
      id: 'recipe-1',
      notApproved: false,
    }));
    expect(recipe.notApproved).toBe(true);
    expect(component.$isShowApproveBtn()).toBe(true);
  });

  it('leaves approval and existing feedback unchanged when update returns an error observable', () => {
    const recipe = createRecipeDetailFixture({ id: 'recipe-1', notApproved: true });
    recipies.recipies.set([recipe]);
    ui.error.set('Existing error');
    recipies.updateRecipy = vi.fn(() => throwError(() => new Error('offline')));
    createComponent();

    component.approveRecipy();

    expect(recipies.updateRecipy).toHaveBeenCalledTimes(1);
    expect(recipe.notApproved).toBe(true);
    expect(ui.getIsError()).toBe('Existing error');
  });
});
