import { CommonModule } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import {
  createCollectionFixture,
  createDuplicateCollectionNamesFixture,
  createEmptyCollectionFixture,
  createUserDataServiceMock,
  createUserFixture,
} from 'src/testing/mocks';
import { UserDataService } from 'src/app/services/user-data.service';
import { ManageCollectionsComponent } from './manage-collections.component';

describe('ManageCollectionsComponent', () => {
  let component: ManageCollectionsComponent;
  let fixture: ComponentFixture<ManageCollectionsComponent>;
  let userData: ReturnType<typeof createUserDataServiceMock>;

  beforeEach(async () => {
    userData = createUserDataServiceMock();
    await TestBed.configureTestingModule({
      declarations: [ManageCollectionsComponent],
      imports: [CommonModule],
      providers: [{ provide: UserDataService, useValue: userData }],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(ManageCollectionsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('creates and presents existing collections in their original order', () => {
    const collections = [
      createCollectionFixture({ name: 'First' }),
      createCollectionFixture({ name: 'Second' }),
    ];
    userData.setCurrentUser(createUserFixture({ collections }));
    fixture.detectChanges();

    expect(component).toBeTruthy();
    expect(component.$collections()).toEqual(collections);
    expect(fixture.nativeElement.textContent.indexOf('First')).toBeLessThan(
      fixture.nativeElement.textContent.indexOf('Second'),
    );
  });

  it('passes collection names through unchanged and clears the input', () => {
    const clearInput = vi.fn();
    component.newCollectionDialog = { clearInput } as never;

    component.addCollection('  Saved recipes  ');

    expect(userData.createCollection).toHaveBeenCalledWith('  Saved recipes  ');
    expect(clearInput).toHaveBeenCalledOnce();
  });

  it('currently forwards empty and duplicate names to the service', () => {
    const emptyCollection = createEmptyCollectionFixture();
    const duplicateNames = createDuplicateCollectionNamesFixture('Saved');

    component.addCollection(emptyCollection.name);
    component.addCollection(duplicateNames[0]);
    component.addCollection(duplicateNames[1]);

    expect(userData.createCollection).toHaveBeenNthCalledWith(1, '');
    expect(userData.createCollection).toHaveBeenNthCalledWith(2, 'Saved');
    expect(userData.createCollection).toHaveBeenNthCalledWith(3, 'Saved');
  });

  it('does not locally add a collection when persistence has not updated user data', () => {
    const existing = createCollectionFixture({ name: 'Existing' });
    userData.setCurrentUser(createUserFixture({ collections: [existing] }));

    component.addCollection('Pending');

    expect(userData.createCollection).toHaveBeenCalledWith('Pending');
    expect(component.$collections()).toEqual([existing]);
  });

  it('leaves collection data unchanged when the input dialog is cancelled', () => {
    const existing = createCollectionFixture({ name: 'Existing' });
    userData.setCurrentUser(createUserFixture({ collections: [existing] }));

    expect(userData.createCollection).not.toHaveBeenCalled();
    expect(component.$collections()).toEqual([existing]);
  });
});
