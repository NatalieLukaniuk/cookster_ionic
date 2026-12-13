import { CommonModule } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { SIDEBAR_EXPANDED_WIDTH } from 'src/app/shared/constants';
import { UserDataService } from 'src/app/services/user-data.service';
import { createActivatedUserFixture, createRouterMock, createUserDataServiceMock, setViewportSize } from 'src/testing/mocks';
import { HeaderComponent } from './header.component';

describe('HeaderComponent', () => {
  let fixture: ComponentFixture<HeaderComponent>;
  let component: HeaderComponent;
  let router: ReturnType<typeof createRouterMock>;
  let userData: ReturnType<typeof createUserDataServiceMock>;

  async function createComponent(width = 600): Promise<void> {
    setViewportSize(width, 800);
    router = createRouterMock();
    userData = createUserDataServiceMock();

    await TestBed.configureTestingModule({
      declarations: [HeaderComponent],
      imports: [CommonModule],
      providers: [
        { provide: Router, useValue: router },
        { provide: UserDataService, useValue: userData },
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(HeaderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  beforeEach(() => createComponent());

  it('renders an Ionic header and full double-toolbar shell by default', () => {
    const header = fixture.nativeElement.querySelector('ion-header');

    expect(header).toBeTruthy();
    expect(header.querySelectorAll('ion-toolbar')).toHaveLength(2);
    expect(header.querySelector('ion-menu-button')).toBeTruthy();
  });

  it('can render without the second toolbar while preserving the shell', () => {
    component.isShowDoubleToolbar = false;
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('ion-header')).toBeTruthy();
    expect(fixture.nativeElement.querySelectorAll('ion-toolbar')).toHaveLength(1);
  });

  it('tracks portrait and landscape resize state at the shared desktop boundary', () => {
    expect(component.isDesktop).toBe(false);

    setViewportSize(SIDEBAR_EXPANDED_WIDTH, 420);
    window.dispatchEvent(new Event('resize'));
    expect(component.isDesktop).toBe(true);

    setViewportSize(SIDEBAR_EXPANDED_WIDTH - 1, 900);
    window.dispatchEvent(new Event('resize'));
    expect(component.isDesktop).toBe(false);

    window.dispatchEvent(new Event('resize'));
    window.dispatchEvent(new Event('resize'));
    expect(component.isDesktop).toBe(false);
  });

  it('shows the login action for an anonymous cached user and hides it after activation', () => {
    expect(fixture.nativeElement.querySelector('ion-buttons[slot="end"] ion-button')).toBeTruthy();

    userData.setCurrentUser(createActivatedUserFixture());
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('ion-buttons[slot="end"] ion-button')).toBeNull();
  });

  it('keeps the authenticated rendering for the role from cached auth state', () => {
    userData.setCurrentUser(createActivatedUserFixture());
    fixture.detectChanges();

    expect(userData.isUserLoggedIn()).toBe(true);
    expect(fixture.nativeElement.querySelector('ion-buttons[slot="end"] ion-button')).toBeNull();
  });

  it('navigates once to the existing login URL for one action', () => {
    component.goLogin();

    expect(router.navigate).toHaveBeenCalledOnce();
    expect(router.navigate).toHaveBeenCalledWith(['tabs', 'auth']);
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });
});
