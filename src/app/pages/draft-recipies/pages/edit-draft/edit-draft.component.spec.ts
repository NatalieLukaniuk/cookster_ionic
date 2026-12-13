import { CommonModule } from '@angular/common';
import { Component, CUSTOM_ELEMENTS_SCHEMA, Input } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { createActivatedRouteMock, createDraftRecipeFixture, createUserDataServiceMock, createUserFixture } from 'src/testing/mocks';
import { DraftRecipy } from 'src/app/models/recipies.models';
import { UserDataService } from 'src/app/services/user-data.service';
import { EditDraftComponent } from './edit-draft.component';

@Component({ selector: 'app-recipy-constructor', template: '' })
class RecipyConstructorStubComponent {
  @Input() recipyToPatch: DraftRecipy | undefined;
  @Input() recipyToPatchOrder: number | undefined;
}

describe('EditDraftComponent', () => {
  let component: EditDraftComponent;
  let fixture: ComponentFixture<EditDraftComponent>;
  let userData: ReturnType<typeof createUserDataServiceMock>;
  let route: ReturnType<typeof createActivatedRouteMock>;

  async function createComponent(
    queryParams: Record<string, string> = { order: '0' },
    drafts: DraftRecipy[] = [],
  ): Promise<void> {
    userData = createUserDataServiceMock();
    if (drafts.length > 0) {
      userData.setCurrentUser(createUserFixture({ draftRecipies: drafts }));
    }
    route = createActivatedRouteMock({}, { queryParams });
    await TestBed.configureTestingModule({
      declarations: [EditDraftComponent, RecipyConstructorStubComponent],
      imports: [CommonModule],
      providers: [
        { provide: UserDataService, useValue: userData },
        { provide: ActivatedRoute, useValue: route },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();
    fixture = TestBed.createComponent(EditDraftComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  it('selects the draft by its route query index and passes it to the constructor', async () => {
    const first = createDraftRecipeFixture({ name: 'First draft' });
    const selected = createDraftRecipeFixture({ name: 'Selected draft' });
    await createComponent({ order: '1' }, [first, selected]);
    const constructor = fixture.debugElement.query(
      By.directive(RecipyConstructorStubComponent),
    )?.componentInstance as RecipyConstructorStubComponent | undefined;

    expect(component).toBeTruthy();
    expect(component.$currentDraftOrder()).toBe('1');
    expect(component.$recipy()).toEqual(selected);
    expect(constructor?.recipyToPatch).toEqual(selected);
    expect(constructor?.recipyToPatchOrder).toBe('1');
  });

  it('handles a stale route index by rendering no constructor', async () => {
    await createComponent({ order: '9' });

    expect(component.$recipy()).toBeUndefined();
    expect(fixture.nativeElement.querySelector('app-recipy-constructor')).toBeNull();
  });

  it('handles a missing route index with the currently initialized default index', async () => {
    const draft = createDraftRecipeFixture();
    await createComponent({}, [draft]);

    expect(component.$currentDraftOrder()).toBeUndefined();
    expect(component.$recipy()).toBeUndefined();
  });

  it('does not invoke draft persistence before the constructor child is acted on', async () => {
    const draft = createDraftRecipeFixture();
    await createComponent({ order: '0' }, [draft]);

    expect(component.$recipy()).toEqual(draft);
    expect(userData.updateDraftRecipy).not.toHaveBeenCalled();
    expect(userData.addDraftRecipy).not.toHaveBeenCalled();
    expect(userData.deleteDraftRecipy).not.toHaveBeenCalled();
  });
});
