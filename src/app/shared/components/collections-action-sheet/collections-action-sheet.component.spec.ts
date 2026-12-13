import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createRecipeFixture, createUserDataServiceMock, createUserFixture } from 'src/testing/mocks';
import { UserDataService } from 'src/app/services/user-data.service';
import { CollectionsActionSheetComponent } from './collections-action-sheet.component';

describe('CollectionsActionSheetComponent', () => {
  let component: CollectionsActionSheetComponent;
  let fixture: ComponentFixture<CollectionsActionSheetComponent>;
  let userData: ReturnType<typeof createUserDataServiceMock>;

  const recipe = createRecipeFixture({ id: 'recipe-1', name: 'Collection recipe' });
  const seedCollections = () => [
    { name: 'Zeta', recipies: ['recipe-1', 'recipe-1'] },
    { name: 'Alpha', recipies: [] },
    { name: 'Empty', recipies: [] },
  ];

  beforeEach(async () => {
    userData = createUserDataServiceMock();
    userData.setCurrentUser(createUserFixture({ collections: seedCollections() }));

    await TestBed.configureTestingModule({
      declarations: [CollectionsActionSheetComponent],
      providers: [{ provide: UserDataService, useValue: userData }],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(CollectionsActionSheetComponent);
    fixture.componentRef.setInput('recipy', recipe);
    fixture.detectChanges();
    component = fixture.componentInstance;
  });

  it('builds initial membership items in collection order with exact labels', () => {
    expect(component.actionSheetItems.map(item => item.text)).toEqual(['Zeta', 'Alpha', 'Empty']);
    expect(component.actionSheetItems.map(item => item.icon)).toEqual([
      'checkmark-outline',
      '',
      '',
    ]);
    expect(component.actionSheetItems.every(item => item.role === 'selected')).toBe(true);
    expect(component.getIsInCollection('Zeta')).toBe('recipe-1');
    expect(component.getIsInCollection('Alpha')).toBeUndefined();
  });

  it('adds a recipe to one collection with a single immutable update batch', () => {
    const original = userData.userRecipeCollections();

    component.onCollectionSelected('Alpha');

    expect(userData.updateCollections).toHaveBeenCalledOnce();
    const update = userData.updateCollections.mock.calls[0]?.[0];
    expect(update).toEqual([
      { name: 'Zeta', recipies: ['recipe-1', 'recipe-1'] },
      { name: 'Alpha', recipies: ['recipe-1'] },
      { name: 'Empty', recipies: [] },
    ]);
    expect(userData.userRecipeCollections()).toBe(original);
    expect(original[1].recipies).toEqual([]);
  });

  it('removes every duplicate recipe ID from the selected collection only', () => {
    const original = userData.userRecipeCollections();

    component.onCollectionSelected('Zeta');

    expect(userData.updateCollections).toHaveBeenCalledOnce();
    expect(userData.updateCollections.mock.calls[0]?.[0][0].recipies).toEqual([]);
    expect(original[0].recipies).toEqual(['recipe-1', 'recipe-1']);
  });

  it('supports missing and empty collection recipe arrays without mutating cached state', () => {
    const collections = [
      { name: 'Missing', recipies: undefined as unknown as string[] },
      { name: 'Empty', recipies: [] },
    ];
    userData.setCurrentUser(createUserFixture({ collections }));

    component.onCollectionSelected('Missing');

    expect(userData.updateCollections).toHaveBeenCalledOnce();
    expect(userData.updateCollections.mock.calls[0]?.[0]).toEqual([
      { name: 'Missing', recipies: ['recipe-1'] },
      { name: 'Empty', recipies: [] },
    ]);
    expect(collections[0].recipies).toBeUndefined();
  });

  it('renders no action-sheet choices when the user has no collections', () => {
    userData.setCurrentUser(createUserFixture({ collections: [] }));

    component.updateItems();

    expect(component.actionSheetItems).toEqual([]);
    expect(userData.updateCollections).not.toHaveBeenCalled();
  });

  it('leaves memberships unchanged and emits dismissal when the sheet is cancelled', () => {
    const dismissed = vi.fn();
    component.dismissed.subscribe(dismissed);
    const original = structuredClone(userData.userRecipeCollections());

    component.onDismissed(new CustomEvent('didDismiss', {
      detail: { role: 'cancel', data: undefined },
    }));

    expect(userData.updateCollections).not.toHaveBeenCalled();
    expect(userData.userRecipeCollections()).toEqual(original);
    expect(dismissed).toHaveBeenCalledOnce();
  });

  it('processes a selected sheet button exactly once and does not navigate', () => {
    component.onDismissed(new CustomEvent('didDismiss', {
      detail: { role: 'selected', data: { collection: 'Empty' } },
    }));

    expect(userData.updateCollections).toHaveBeenCalledOnce();
    expect(userData.updateCollections.mock.calls[0]?.[0][2].recipies).toEqual(['recipe-1']);
  });

  it('keeps cached checkbox state unchanged while persistence is pending', () => {
    const original = userData.userRecipeCollections();

    component.onCollectionSelected('Alpha');

    expect(component.getIsInCollection('Alpha')).toBeUndefined();
    expect(component.getItems()[1].icon).toBe('');
    expect(userData.userRecipeCollections()).toBe(original);
  });

  it('keeps cached checkbox state unchanged when persistence throws as rejected', () => {
    const original = userData.userRecipeCollections();
    const rejected = new Error('offline');
    userData.updateCollections.mockImplementation(() => {
      throw rejected;
    });

    expect(() => component.onCollectionSelected('Alpha')).toThrow(rejected);

    expect(component.getIsInCollection('Alpha')).toBeUndefined();
    expect(original[1].recipies).toEqual([]);
    expect(userData.userRecipeCollections()).toBe(original);
  });

  it('makes one persistence call for each repeated mutation batch', () => {
    component.onCollectionSelected('Empty');
    component.onCollectionSelected('Alpha');

    expect(userData.updateCollections).toHaveBeenCalledTimes(2);
  });
});
