import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FiltersService } from 'src/app/filters/services/filters.service';
import { LayoutService } from 'src/app/services/layout.service';
import { RecipiesService } from 'src/app/services/recipies.service';
import { UserDataService } from 'src/app/services/user-data.service';
import {
  createFiltersServiceMock,
  createInfiniteScrollEventMock,
  createLayoutServiceMock,
  createRecipiesServiceMock,
  createRecipeFixture,
  createScrollEventMock,
  createUserDataServiceMock,
  makeFilters,
} from 'src/testing/mocks';
import { RecipiesContainerPage } from './recipies.page';

describe('RecipiesContainerPage', () => {
  let component: RecipiesContainerPage;
  let fixture: ComponentFixture<RecipiesContainerPage>;
  let filtersService: ReturnType<typeof createFiltersServiceMock>;
  let recipiesService: ReturnType<typeof createRecipiesServiceMock>;

  beforeEach(async () => {
    filtersService = createFiltersServiceMock();
    recipiesService = createRecipiesServiceMock();

    await TestBed.configureTestingModule({
      declarations: [RecipiesContainerPage],
      providers: [
        { provide: FiltersService, useValue: filtersService },
        { provide: RecipiesService, useValue: recipiesService },
        { provide: UserDataService, useValue: createUserDataServiceMock() },
        { provide: LayoutService, useValue: createLayoutServiceMock() },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(RecipiesContainerPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('starts on the small-screen page size and exposes the current filter state', () => {
    const filters = makeFilters({ search: 'soup' });
    filtersService.setFilters(filters);

    expect(component.numberOfRecipiesToDisaplyAtOnce).toBe(3);
    expect(component.numberOfRecipiesToDisplay()).toBe(3);
    expect(component.$currentFilters()).toEqual(filters);
    expect(component.$isShowWidget()).toBe(true);
  });

  it('keeps the existing inclusive index when calculating the visible recipe list', () => {
    const recipes = Array.from({ length: 5 }, (_, index) =>
      createRecipeFixture({ id: `recipe-${index}` }),
    );
    recipiesService.setRecipies(recipes);

    expect(component.$recipiesToDisplay()).toHaveLength(4);
    expect(component.$recipiesToDisplay()).toEqual(recipes.slice(0, 4));
  });

  it('shows the go-top control only after the current scroll threshold', () => {
    component.onscroll(createScrollEventMock(500));
    expect(component.showGoTop).toBe(false);

    component.onscroll(createScrollEventMock(501));
    expect(component.showGoTop).toBe(true);
  });

  it('scrolls the content to the top when goTop is called', () => {
    const scrollToTop = vi.fn();
    component.scrollingContainer = { scrollToTop };

    component.goTop();

    expect(scrollToTop).toHaveBeenCalledOnce();
  });

  it('increments the visible count and completes each infinite-scroll event without writing recipes', () => {
    const recipes = Array.from({ length: 8 }, (_, index) =>
      createRecipeFixture({ id: `recipe-${index}` }),
    );
    recipiesService.setRecipies(recipes);
    const event = createInfiniteScrollEventMock();

    component.onIonInfinite(event);
    component.onIonInfinite(event);

    expect(component.numberOfRecipiesToDisplay()).toBe(9);
    expect(component.$recipies()).toEqual(recipes);
    expect(component.$recipiesToDisplay()).toHaveLength(8);
    expect(event.target.complete).toHaveBeenCalledTimes(2);
    expect(event.complete).not.toHaveBeenCalled();
    expect(recipiesService.loadRecipies).not.toHaveBeenCalled();
    expect(recipiesService.addNewRecipy).not.toHaveBeenCalled();
    expect(recipiesService.updateRecipy).not.toHaveBeenCalled();
  });

  it('keeps an empty recipe list empty while still completing an infinite event', () => {
    const event = createInfiniteScrollEventMock();

    component.onIonInfinite(event);

    expect(component.$recipiesToDisplay()).toEqual([]);
    expect(component.numberOfRecipiesToDisplay()).toBe(6);
    expect(event.target.complete).toHaveBeenCalledOnce();
  });
});
