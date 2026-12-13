import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { RecipiesService } from 'src/app/services/recipies.service';
import { UserDataService } from 'src/app/services/user-data.service';
import {
  createRecipeFixture,
  createRecipiesServiceMock,
  createUserDataServiceMock,
  createUserFixture,
} from 'src/testing/mocks';
import { AddRecipyToNoShowComponent } from './add-recipy-to-no-show.component';

describe('AddRecipyToNoShowComponent', () => {
  let fixture: ComponentFixture<AddRecipyToNoShowComponent>;
  let component: AddRecipyToNoShowComponent;
  let recipies: ReturnType<typeof createRecipiesServiceMock>;
  let userData: ReturnType<typeof createUserDataServiceMock>;

  beforeEach(async () => {
    recipies = createRecipiesServiceMock();
    userData = createUserDataServiceMock();
    userData.setCurrentUser(createUserFixture());

    await TestBed.configureTestingModule({
      declarations: [AddRecipyToNoShowComponent],
      providers: [
        { provide: RecipiesService, useValue: recipies },
        { provide: UserDataService, useValue: userData },
      ],
    })
      .overrideComponent(AddRecipyToNoShowComponent, { set: { template: '' } })
      .compileComponents();

    fixture = TestBed.createComponent(AddRecipyToNoShowComponent);
    fixture.componentRef.setInput('recipy', createRecipeFixture({ id: 'recipe-1' }));
    fixture.detectChanges();
    component = fixture.componentInstance;
  });

  it('reflects login and hidden state from the injected services', () => {
    expect(component.$isUserLoggedIn()).toBe(true);
    expect(component.$isHidden()).toBe(false);

    recipies.setNoShowIds(['recipe-1']);
    expect(component.$isHidden()).toBe(true);

    userData.resetCurrentUser();
    expect(component.$isUserLoggedIn()).toBe(false);
  });

  it('adds a visible recipe to no-show once and emits the click output', async () => {
    const emitted = vi.fn();
    component.btnClicked.subscribe(emitted);
    recipies.setNoShowIds(['other']);

    await component.toggleNoShow();

    expect(userData.updateNoShowRecipies).toHaveBeenCalledOnce();
    expect(userData.updateNoShowRecipies).toHaveBeenCalledWith(['other', 'recipe-1']);
    expect(emitted).toHaveBeenCalledOnce();
  });

  it('removes every occurrence of an already hidden recipe without mutating source state', async () => {
    const source = ['recipe-1', 'other', 'recipe-1'];
    recipies.setNoShowIds(source);

    await component.toggleNoShow();

    expect(userData.updateNoShowRecipies).toHaveBeenCalledWith(['other']);
    expect(recipies.$noShowIds()).toEqual(source);
  });

  it('does nothing when the recipe ID is missing', async () => {
    fixture.componentRef.setInput('recipy', createRecipeFixture({ id: '' }));
    fixture.detectChanges();
    const emitted = vi.fn();
    component.btnClicked.subscribe(emitted);

    await component.toggleNoShow();

    expect(userData.updateNoShowRecipies).not.toHaveBeenCalled();
    expect(emitted).not.toHaveBeenCalled();
  });

  it('preserves one pending write under repeated toggles', async () => {
    let resolveWrite!: () => void;
    const pending = new Promise<void>(resolve => { resolveWrite = resolve; });
    userData.updateNoShowRecipies.mockImplementation(() => pending as unknown as void);

    const first = component.toggleNoShow();
    await component.toggleNoShow();

    expect(userData.updateNoShowRecipies).toHaveBeenCalledOnce();
    expect(component.isPending).toBe(true);
    expect(recipies.$noShowIds()).toEqual([]);

    resolveWrite();
    await first;
  });

  it('rolls back to the existing membership and releases the guard when persistence rejects', async () => {
    const failure = new Error('offline');
    const emitted = vi.fn();
    component.btnClicked.subscribe(emitted);
    recipies.setNoShowIds(['existing']);
    userData.updateNoShowRecipies.mockImplementation(() => Promise.reject(failure) as unknown as void);

    await expect(component.toggleNoShow()).rejects.toThrow(failure);

    expect(recipies.$noShowIds()).toEqual(['existing']);
    expect(component.$isHidden()).toBe(false);
    expect(component.isPending).toBe(false);
    expect(emitted).not.toHaveBeenCalled();
  });
});
