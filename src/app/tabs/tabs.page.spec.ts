import { CommonModule } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { Role } from 'src/app/models/auth.models';
import { UserDataService } from 'src/app/services/user-data.service';
import {
  createActivatedUserFixture,
  createRouterMock,
  createUserDataServiceMock,
  setViewportSize,
} from 'src/testing/mocks';
import { TabsPage } from './tabs.page';

describe('TabsPage', () => {
  let fixture: ComponentFixture<TabsPage>;
  let component: TabsPage;
  let userData: ReturnType<typeof createUserDataServiceMock>;
  let router: ReturnType<typeof createRouterMock>;

  function tabs(): string[] {
    const buttons = (fixture.nativeElement as HTMLElement)
      .querySelectorAll<Element>('ion-tab-button');
    return Array.from(buttons)
      .map(button => button.getAttribute('tab') ?? '');
  }

  beforeEach(async () => {
    userData = createUserDataServiceMock();
    router = createRouterMock();

    await TestBed.configureTestingModule({
      declarations: [TabsPage],
      imports: [CommonModule],
      providers: [
        { provide: UserDataService, useValue: userData },
        { provide: Router, useValue: router },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(TabsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('creates the Ionic routed tab shell without navigation side effects', () => {
    expect(component).toBeTruthy();
    expect(fixture.nativeElement.querySelector('ion-tabs')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('ion-tab-bar[slot="bottom"]')).toBeTruthy();
    expect(router.navigate).not.toHaveBeenCalled();
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('shows only the recipe route when no cached user is available', () => {
    expect(userData.currentUser()).toBeNull();
    expect(tabs()).toEqual(['recipies']);
  });

  it.each([Role.User, Role.Admin])('shows member tabs for the activated %s role', role => {
    userData.setCurrentUser(createActivatedUserFixture(role));
    fixture.detectChanges();

    expect(tabs()).toEqual(['recipies', 'calendar', 'shopping-list', 'profile']);
  });

  it('removes member-only tabs when cached auth state is lost without routing', () => {
    userData.setCurrentUser(createActivatedUserFixture());
    fixture.detectChanges();
    expect(tabs()).toHaveLength(4);

    userData.resetCurrentUser();
    fixture.detectChanges();

    expect(tabs()).toEqual(['recipies']);
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it.each([
    [390, 844],
    [844, 390],
  ])('preserves the bottom tab shell at viewport %sx%s', (width, height) => {
    userData.setCurrentUser(createActivatedUserFixture());
    setViewportSize(width, height);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('ion-tab-bar[slot="bottom"]')).toBeTruthy();
    expect(tabs()).toEqual(['recipies', 'calendar', 'shopping-list', 'profile']);
  });
});
