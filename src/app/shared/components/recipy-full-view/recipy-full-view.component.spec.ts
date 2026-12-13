/* tslint:disable:no-unused-variable */
import { CommonModule } from '@angular/common';
import { Component, CUSTOM_ELEMENTS_SCHEMA, EventEmitter, Input, Output, SimpleChange } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Recipy } from 'src/app/models/recipies.models';
import { LayoutService } from 'src/app/services/layout.service';
import { createLayoutServiceMock, createRecipeFixture, setComponentInputs } from 'src/testing/mocks';
import { ItemOption } from '../ingredient/ingredient.component';
import { RecipyFullViewComponent } from './recipy-full-view.component';

@Component({
  selector: 'app-ingredients-tab',
  template: '',
})
class IngredientsTabStubComponent {
  @Input() recipy!: Recipy;
  @Input() portions!: number;
  @Input() amountPerPortion!: number;
  @Input() ingredStartOptions: ItemOption[] = [];
  @Output() portionsChanged = new EventEmitter<{ portions: number; amountPerPortion: number }>();
}

@Component({
  selector: 'app-info-tab',
  template: '',
})
class InfoTabStubComponent {
  @Input() recipy!: Recipy;
}

describe('RecipyFullViewComponent', () => {
  let fixture: ComponentFixture<RecipyFullViewComponent>;
  let component: RecipyFullViewComponent;
  let layout: ReturnType<typeof createLayoutServiceMock>;
  let recipe: Recipy;

  beforeEach(async () => {
    layout = createLayoutServiceMock();
    recipe = createRecipeFixture({
      steps: [
        { description: 'Prepare the base', timeActive: 10, timePassive: 0 },
        { description: 'Serve the dish', timeActive: 5, timePassive: 0 },
      ],
    });

    await TestBed.configureTestingModule({
      declarations: [
        RecipyFullViewComponent,
        IngredientsTabStubComponent,
        InfoTabStubComponent,
      ],
      imports: [CommonModule],
      providers: [{ provide: LayoutService, useValue: layout }],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(RecipyFullViewComponent);
    component = fixture.componentInstance;
  });

  function render(recipy: Recipy | null = recipe): void {
    setComponentInputs(fixture, { recipy });
  }

  function showTab(value: string): void {
    component.onTabChange({ detail: { value } });
    fixture.detectChanges();
  }

  it('renders the existing empty state without losing the last portion settings', () => {
    setComponentInputs(fixture, { recipy: null, portions: 6, amountPerPortion: 275 });

    expect(fixture.nativeElement.textContent).toContain("There's no such recipy");
    expect(component.portions).toBe(6);
    expect(component.amountPerPortion).toBe(275);

    setComponentInputs(fixture, { recipy: recipe });

    expect(component.portions).toBe(6);
    expect(component.amountPerPortion).toBe(275);
    expect(fixture.debugElement.query(
      element => element.componentInstance instanceof IngredientsTabStubComponent,
    ).componentInstance).toMatchObject({ portions: 6, amountPerPortion: 275, recipy: recipe });
  });

  it('switches among supported tabs and ignores unsupported tab values', () => {
    render();
    expect(fixture.nativeElement.querySelector('ion-segment')).toBeTruthy();

    showTab('steps');
    expect(component.currentTab).toBe('steps');
    expect(fixture.nativeElement.querySelectorAll('ion-item')).toHaveLength(recipe.steps.length);

    showTab('info');
    expect(component.currentTab).toBe('info');
    expect(fixture.nativeElement.querySelector('app-info-tab')).toBeTruthy();

    showTab('unknown');
    expect(component.currentTab).toBe('info');
  });

  it('updates the visible recipe when the input changes', () => {
    const first = createRecipeFixture({ id: 'first', name: 'First' });
    const second = createRecipeFixture({
      id: 'second',
      name: 'Second',
      steps: [{ description: 'Only second step', timeActive: 1, timePassive: 0 }],
    });
    setComponentInputs(fixture, { recipy: first });
    showTab('steps');
    expect(fixture.nativeElement.textContent).toContain(first.steps[0].description);

    setComponentInputs(fixture, { recipy: second });

    expect(fixture.nativeElement.textContent).toContain('Only second step');
    expect(fixture.nativeElement.textContent).not.toContain(first.steps[0].description);
  });

  it('hides the segment in landscape while preserving the active tab content', () => {
    render();
    showTab('info');

    layout.landscape$.next(true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('ion-segment')).toBeNull();
    expect(fixture.nativeElement.querySelector('app-info-tab')).toBeTruthy();
  });

  it('uses the wide-screen class layout instead of tab-only content when big', async () => {
    TestBed.resetTestingModule();
    layout = createLayoutServiceMock({ getIsBigScreen: vi.fn(() => true) });
    await TestBed.configureTestingModule({
      declarations: [
        RecipyFullViewComponent,
        IngredientsTabStubComponent,
        InfoTabStubComponent,
      ],
      imports: [CommonModule],
      providers: [{ provide: LayoutService, useValue: layout }],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
    fixture = TestBed.createComponent(RecipyFullViewComponent);
    component = fixture.componentInstance;
    render();

    expect(fixture.nativeElement.querySelector('.wide-screen-view')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.wide-screen-view-products')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.wide-screen-view-steps')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.wide-screen-view-info')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('app-ingredients-tab')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('app-info-tab')).toBeTruthy();
  });

  it('propagates clamped portion changes without mutating the recipe', () => {
    const snapshot = structuredClone(recipe);
    setComponentInputs(fixture, { recipy: recipe, portions: 4, amountPerPortion: 200 });
    const emitted = vi.fn();
    component.portionsChanged.subscribe(emitted);

    component.onPortionsChanged({ portions: 0, amountPerPortion: -10 });
    component.onPortionsChanged({ portions: Number.NaN, amountPerPortion: Number.POSITIVE_INFINITY });

    expect(emitted).toHaveBeenNthCalledWith(1, { portions: 1, amountPerPortion: 1 });
    expect(emitted).toHaveBeenNthCalledWith(2, { portions: 4, amountPerPortion: 200 });
    expect(recipe).toEqual(snapshot);
  });

  it('forwards child portion events and leaves component inputs unchanged', () => {
    setComponentInputs(fixture, { recipy: recipe, portions: 3, amountPerPortion: 180 });
    const emitted = vi.fn();
    component.portionsChanged.subscribe(emitted);
    const ingredients = fixture.debugElement.query(
      element => element.componentInstance instanceof IngredientsTabStubComponent,
    ).componentInstance as IngredientsTabStubComponent;

    ingredients.portionsChanged.emit({ portions: 8, amountPerPortion: 225 });

    expect(emitted).toHaveBeenCalledWith({ portions: 8, amountPerPortion: 225 });
    expect(component.portions).toBe(3);
    expect(component.amountPerPortion).toBe(180);
  });

  it('derives the shared header offset only when a header exists', () => {
    component.header = {
      nativeElement: { offsetHeight: 64 },
    } as never;

    component.ngOnChanges({ recipy: new SimpleChange(null, recipe, true) });

    expect(document.documentElement.style.getPropertyValue('--header-height')).toBe('94px');
  });
});
