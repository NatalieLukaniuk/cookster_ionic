import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { of } from 'rxjs';
import { Role } from 'src/app/models/auth.models';
import { InfoTabComponent } from './info-tab.component';
import { RecipiesService } from 'src/app/services/recipies.service';
import { UserDataService } from 'src/app/services/user-data.service';
import { NormalizeTimePipe } from 'src/app/shared/pipes/normalize-time.pipe';
import {
  createRecipeDetailFixture,
  createRecipiesServiceMock,
  createUserDataServiceMock,
  createUserFixture,
} from 'src/testing/mocks';

describe('InfoTabComponent', () => {
  let fixture: ComponentFixture<InfoTabComponent>;
  let component: InfoTabComponent;
  let recipies: ReturnType<typeof createRecipiesServiceMock>;
  let userData: ReturnType<typeof createUserDataServiceMock>;

  beforeEach(async () => {
    recipies = createRecipiesServiceMock();
    userData = createUserDataServiceMock();
    await TestBed.configureTestingModule({
      imports: [CommonModule],
      declarations: [InfoTabComponent, NormalizeTimePipe],
      providers: [
        { provide: RecipiesService, useValue: recipies },
        { provide: UserDataService, useValue: userData },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
  });

  function createComponent(recipe = createRecipeDetailFixture()): void {
    fixture = TestBed.createComponent(InfoTabComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('recipy', recipe);
    fixture.detectChanges();
  }

  it('shows approval controls to admins but not to members', () => {
    const recipe = createRecipeDetailFixture();
    userData.setCurrentUser(createUserFixture({ role: Role.Admin }));
    createComponent(recipe);
    const adminCheckbox = fixture.nativeElement.querySelector('ion-checkbox') as
      (HTMLElement & { checked: boolean }) | null;
    expect(adminCheckbox).not.toBeNull();
    expect(adminCheckbox?.checked).toBe(false);

    fixture.componentRef.setInput('recipy', { ...recipe, isCheckedAndApproved: true });
    fixture.detectChanges();
    expect(adminCheckbox?.checked).toBe(true);

    fixture.destroy();
    userData.setCurrentUser(createUserFixture({ role: Role.User }));
    createComponent(recipe);
    expect(fixture.nativeElement.querySelector('ion-checkbox')).toBeNull();
  });

  it('delegates an admin approval change without mutating the input recipe', () => {
    const recipe = createRecipeDetailFixture({ isCheckedAndApproved: false });
    userData.setCurrentUser(createUserFixture({ role: Role.Admin }));
    recipies.updateRecipy = vi.fn(() => of(null));
    createComponent(recipe);

    component.onisCheckedAndApprovedClicked({ detail: { checked: true } });

    expect(recipies.updateRecipy).toHaveBeenCalledWith(expect.objectContaining({
      id: recipe.id,
      isCheckedAndApproved: true,
    }));
    expect(recipe.isCheckedAndApproved).toBe(false);
  });

  it('does not submit changes for a member, including direct handler invocation', () => {
    userData.setCurrentUser(createUserFixture({ role: Role.User }));
    createComponent(createRecipeDetailFixture({ isCheckedAndApproved: true }));

    component.onisCheckedAndApprovedClicked({ detail: { checked: false } });

    expect(recipies.updateRecipy).not.toHaveBeenCalled();
  });

  it('keeps checked state and existing error feedback when an update emits no saved recipe', () => {
    const recipe = createRecipeDetailFixture({ isCheckedAndApproved: true });
    userData.setCurrentUser(createUserFixture({ role: Role.Admin }));
    recipies.updateRecipy = vi.fn(() => of(null));
    createComponent(recipe);

    component.onisCheckedAndApprovedClicked({ detail: { checked: false } });

    expect(recipe.isCheckedAndApproved).toBe(true);
    expect(recipies.updateRecipy).toHaveBeenCalledTimes(1);
  });

  it('computes displayed tags and times and tolerates missing author/date values', () => {
    const recipe = createRecipeDetailFixture({
      author: '',
      createdOn: 0,
      steps: [{ description: 'Cook', timeActive: 15, timePassive: 30 }],
    });
    createComponent(recipe);

    expect(component.$activeTime()).toBe(15);
    expect(component.$passiveTime()).toBe(30);
    expect(component.$tags()).toEqual([]);
    expect(fixture.nativeElement.textContent).toContain('45хв');
  });
});
