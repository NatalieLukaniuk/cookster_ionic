import { CommonModule } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import {
  createHiddenRecipeFixture,
  createInfiniteScrollEventMock,
  createPreferencesFixture,
  createRecipiesServiceMock,
  createUserDataServiceMock,
  createUserFixture,
} from 'src/testing/mocks';
import { RecipiesService } from 'src/app/services/recipies.service';
import { UserDataService } from 'src/app/services/user-data.service';
import { HiddenRecipiesComponent } from './hidden-recipies.component';

describe('HiddenRecipiesComponent', () => {
  let fixture: ComponentFixture<HiddenRecipiesComponent>;
  let recipies: ReturnType<typeof createRecipiesServiceMock>;
  let userData: ReturnType<typeof createUserDataServiceMock>;

  beforeEach(async () => {
    recipies = createRecipiesServiceMock();
    userData = createUserDataServiceMock();
    await TestBed.configureTestingModule({
      declarations: [HiddenRecipiesComponent],
      imports: [CommonModule],
      providers: [
        { provide: RecipiesService, useValue: recipies },
        { provide: UserDataService, useValue: userData },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
    fixture = TestBed.createComponent(HiddenRecipiesComponent);
    fixture.detectChanges();
  });

  it('starts by showing the first ten hidden recipes', () => {
    const hidden = Array.from({ length: 12 }, (_, index) =>
      createHiddenRecipeFixture({ id: `hidden-${index}` }),
    );
    recipies.setRecipies(hidden);
    recipies.setNoShowIds(hidden.map(recipe => recipe.id));
    fixture.detectChanges();

    expect(fixture.componentInstance.numberOfRecipiesToDisplay).toBe(10);
    expect(fixture.componentInstance.$hiddenRecipies()).toEqual(hidden);
    expect(fixture.nativeElement.querySelectorAll('app-recipe-card')).toHaveLength(12);
  });

  it('increases the displayed count and completes each infinite-scroll event', () => {
    const event = createInfiniteScrollEventMock();

    fixture.componentInstance.onIonInfinite(event as never);

    expect(fixture.componentInstance.numberOfRecipiesToDisplay).toBe(20);
    expect(event.target.complete).toHaveBeenCalledOnce();
  });

  it('shows no hidden recipes when the hidden-ID filter produces no matches', () => {
    recipies.setRecipies([createHiddenRecipeFixture({ id: 'visible' })]);
    recipies.setNoShowIds(['different-id']);
    userData.setCurrentUser(createUserFixture({
      preferences: createPreferencesFixture({ noShowRecipies: [] }),
    }));
    fixture.detectChanges();

    expect(fixture.componentInstance.$hiddenRecipies()).toEqual([]);
    expect(fixture.nativeElement.querySelectorAll('app-recipe-card')).toHaveLength(0);
    expect(fixture.nativeElement.textContent).toContain('Немає прихованих рецептів');
  });

  it('filters recipes by hidden IDs and supports repeated loads', () => {
    const hidden = createHiddenRecipeFixture({ id: 'hidden-id' });
    const visible = createHiddenRecipeFixture({ id: 'visible-id' });
    recipies.setRecipies([hidden, visible]);
    recipies.setNoShowIds(['hidden-id']);
    const firstEvent = createInfiniteScrollEventMock();
    const secondEvent = createInfiniteScrollEventMock();

    fixture.componentInstance.onIonInfinite(firstEvent as never);
    fixture.componentInstance.onIonInfinite(secondEvent as never);

    expect(fixture.componentInstance.$hiddenRecipies()).toEqual([hidden]);
    expect(fixture.componentInstance.numberOfRecipiesToDisplay).toBe(30);
    expect(firstEvent.target.complete).toHaveBeenCalledOnce();
    expect(secondEvent.target.complete).toHaveBeenCalledOnce();
  });
});
