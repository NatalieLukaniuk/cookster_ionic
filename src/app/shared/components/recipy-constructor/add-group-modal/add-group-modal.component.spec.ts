/* tslint:disable:no-unused-variable */
import { NO_ERRORS_SCHEMA, SimpleChange } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IonModal } from '@ionic/angular';
import { createIonModalMock, setViewport } from 'src/testing/mocks';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@ionic/angular', () => ({
  IonModal: class IonModal {},
}));

import { AddGroupModalComponent } from './add-group-modal.component';

describe('AddGroupModalComponent', () => {
  let fixture: ComponentFixture<AddGroupModalComponent>;
  let component: AddGroupModalComponent;
  let modal: ReturnType<typeof createIonModalMock<string>>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AddGroupModalComponent],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(AddGroupModalComponent);
    component = fixture.componentInstance;
    modal = createIonModalMock<string>();
    fixture.detectChanges();
    component.modal = modal as unknown as IonModal;
  });

  it('creates with the existing default group and local inline modal trigger', () => {
    expect(component).toBeTruthy();
    expect(component._groups).toEqual(['Основна страва']);
    expect(component.selectedgroup).toBe('Основна страва');
    expect(fixture.nativeElement.querySelector('ion-button')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('ion-modal')).toBeTruthy();
  });

  it('clones changed group sets, selects an existing preselection, and handles removals', () => {
    const groups = new Set(['Sauces', 'Main', 'Dessert']);
    component.groups = groups;
    component.preselectedGroup = 'Main';

    component.ngOnChanges({ groups: new SimpleChange(undefined, groups, false) });

    expect(component._groups).toEqual(['Sauces', 'Main', 'Dessert']);
    expect(component._groups).not.toBe(groups);
    expect(component.selectedgroup).toBe('Main');

    const reduced = new Set(['Sauces']);
    component.groups = reduced;
    component.ngOnChanges({ groups: new SimpleChange(groups, reduced, false) });
    expect(component._groups).toEqual(['Sauces']);
    expect(component.selectedgroup).toBe('Sauces');

    component.groups = new Set();
    component.ngOnChanges({ groups: new SimpleChange(reduced, component.groups, false) });
    expect(component._groups).toEqual(['Основна страва']);
  });

  it('uses set equality to preserve local additions and selection for equivalent input sets', () => {
    component._groups = ['Sauces', 'Local'];
    component.selectedgroup = 'Local';
    component.groups = new Set(['Sauces']);

    component.ngOnChanges({
      groups: new SimpleChange(new Set(['Sauces']), new Set(['Sauces']), false),
    });

    expect(component._groups).toEqual(['Sauces', 'Local']);
    expect(component.selectedgroup).toBe('Local');
  });

  it('updates preselection for an existing group without resetting the group list', () => {
    component._groups = ['Sauces', 'Main'];
    component.groups = new Set(component._groups);
    component.preselectedGroup = 'Main';

    component.ngOnChanges({ preselectedGroup: new SimpleChange('Sauces', 'Main', false) });

    expect(component.selectedgroup).toBe('Main');
    expect(component._groups).toEqual(['Sauces', 'Main']);
  });

  it('trims external group names, rejects whitespace, and selects case-duplicate names once', () => {
    component._groups = ['Sauces'];

    component.onGroupName('  ');
    component.onGroupName('  Main  ');
    component.onGroupName('main');

    expect(component._groups).toEqual(['Sauces', 'Main']);
    expect(component.selectedgroup).toBe('Main');
  });

  it('adds valid local groups, clears the entry UI, and leaves invalid/duplicate entries unchanged', () => {
    component.newGroup = '  New group  ';
    component.addNewGroupOn = true;
    component.addGroup();

    expect(component._groups).toContain('New group');
    expect(component.selectedgroup).toBe('New group');
    expect(component.newGroup).toBe('');
    expect(component.addNewGroupOn).toBe(false);

    component.newGroup = 'new GROUP';
    component.addGroup();
    component.newGroup = '  ';
    component.addGroup();

    expect(
      component._groups.filter(
        (group) => group.localeCompare('New group', undefined, { sensitivity: 'accent' }) === 0
      )
    ).toHaveLength(1);
  });

  it('cancels the inline modal with null data and the cancel role', () => {
    component.cancel();

    expect(modal.dismiss).toHaveBeenCalledWith(null, 'cancel');
  });

  it('confirms one immutable output snapshot and dismisses with the same role/data', () => {
    const outputs: string[] = [];
    component.onGroupSelected.subscribe((group) => outputs.push(group));
    component.selectedgroup = 'Main';

    component.confirm();
    const firstOutput = outputs[0];
    component.selectedgroup = 'Sauces';
    component._groups.push('Dessert');

    expect(outputs).toEqual(['Main']);
    expect(firstOutput).toBe('Main');
    expect(modal.dismiss).toHaveBeenCalledWith('Main', 'confirm');
  });

  it('keeps long group selection and modal events usable in a short narrow viewport', () => {
    setViewport(280, 320);
    const longGroup = 'A'.repeat(240);
    const emitted = vi.fn<(group: string) => void>();
    component.onGroupSelected.subscribe(emitted);
    component.selectedgroup = longGroup;

    component.confirm();

    expect(emitted).toHaveBeenCalledWith(longGroup);
    expect(modal.dismiss).toHaveBeenCalledWith(longGroup, 'confirm');
  });
});
