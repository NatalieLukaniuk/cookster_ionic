import { CommonModule } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import {
  createActivatedRouteMock,
  createDraftRecipeFixture,
  createUserDataServiceMock,
  createUserFixture,
  createRouterMock,
} from 'src/testing/mocks';
import { UserDataService } from 'src/app/services/user-data.service';
import { DraftRecipiesPage } from './draft-recipies.page';

describe('DraftRecipiesPage', () => {
  let component: DraftRecipiesPage;
  let fixture: ComponentFixture<DraftRecipiesPage>;
  let userData: ReturnType<typeof createUserDataServiceMock>;
  let router: ReturnType<typeof createRouterMock>;
  let route: ReturnType<typeof createActivatedRouteMock>;

  beforeEach(async () => {
    userData = createUserDataServiceMock();
    router = createRouterMock();
    route = createActivatedRouteMock({ parent: { id: 'draft-route-parent' } });
    await TestBed.configureTestingModule({
      declarations: [DraftRecipiesPage],
      imports: [CommonModule],
      providers: [
        { provide: UserDataService, useValue: userData },
        { provide: Router, useValue: router },
        { provide: ActivatedRoute, useValue: route },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(DraftRecipiesPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('shows drafts from cached user data', () => {
    const drafts = [createDraftRecipeFixture({ name: 'Cached draft' })];
    userData.setCurrentUser(createUserFixture({ draftRecipies: drafts }));
    fixture.detectChanges();

    expect(component).toBeTruthy();
    expect(component.$draftRecipies()).toEqual(drafts);
    expect(fixture.nativeElement.textContent).toContain('Cached draft');
  });

  it('navigates to edit using the selected draft list index as a query parameter', () => {
    const draft = createDraftRecipeFixture();
    const consoleLog = vi.spyOn(console, 'log').mockImplementation(() => undefined);

    component.editDraft(draft, 2);

    expect(router.navigate).toHaveBeenCalledWith(
      ['tabs', 'draft-recipies', 'edit-draft'],
      { relativeTo: route.parent, queryParams: { order: 2 } },
    );
    consoleLog.mockRestore();
  });

  it('deletes by index and leaves navigation unchanged', () => {
    component.deleteDraft(1);

    expect(userData.deleteDraftRecipy).toHaveBeenCalledWith(1);
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('allows repeated delete actions and keeps drafts visible until user data changes', () => {
    const drafts = [createDraftRecipeFixture(), createDraftRecipeFixture({ name: 'Another draft' })];
    userData.setCurrentUser(createUserFixture({ draftRecipies: drafts }));
    fixture.detectChanges();

    component.deleteDraft(0);
    component.deleteDraft(0);
    fixture.detectChanges();

    expect(userData.deleteDraftRecipy).toHaveBeenCalledTimes(2);
    expect(component.$draftRecipies()).toEqual(drafts);
    expect(fixture.nativeElement.textContent).toContain('Draft recipe');
    expect(fixture.nativeElement.textContent).toContain('Another draft');
  });

  it('shows an empty list when there are no drafts', () => {
    userData.setCurrentUser(createUserFixture({ draftRecipies: [] }));
    fixture.detectChanges();

    expect(component.$draftRecipies()).toEqual([]);
    expect(fixture.nativeElement.querySelectorAll('ion-item')).toHaveLength(0);
  });
});
