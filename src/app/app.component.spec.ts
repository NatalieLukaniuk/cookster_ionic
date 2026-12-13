import { CommonModule } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CommentsService } from './comments/comments.service';
import { DialogsService } from './services/dialogs.service';
import { AuthService } from './services/auth.service';
import { LayoutService } from './services/layout.service';
import { ProductsService } from './services/products.service';
import { RecipiesService } from './services/recipies.service';
import { UiService } from './services/ui.service';
import { UserDataService } from './services/user-data.service';
import { AppComponent } from './app.component';
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  createAuthServiceMock,
  createCommentsServiceMock,
  createDialogsServiceMock,
  createLayoutServiceMock,
  createProductsServiceMock,
  createRecipiesServiceMock,
  createRouterMock,
  createUiServiceMock,
  createUserDataServiceMock,
} from 'src/testing/mocks';

interface FirebaseUserMock {
  email: string | null;
  uid: string;
}

type AuthObserver = (user: FirebaseUserMock | null) => void;

const firebaseAuth = vi.hoisted(() => ({
  observer: undefined as AuthObserver | undefined,
  signInWithEmailAndPassword: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  signOut: vi.fn(),
  onAuthStateChanged: vi.fn<(callback: AuthObserver) => () => void>(),
  getAuth: vi.fn(),
}));

vi.mock('firebase/app', () => ({ initializeApp: vi.fn() }));
vi.mock('firebase/auth', () => firebaseAuth);

vi.mock('./comments/comments.service', () => ({ CommentsService: class {} }));
vi.mock('./services/dialogs.service', () => ({ DialogsService: class {} }));
vi.mock('./services/auth.service', () => ({ AuthService: class {} }));
vi.mock('./services/layout.service', () => ({ LayoutService: class {} }));
vi.mock('./services/products.service', () => ({ ProductsService: class {} }));
vi.mock('./services/recipies.service', () => ({ RecipiesService: class {} }));
vi.mock('./services/ui.service', () => ({ UiService: class {} }));
vi.mock('./services/user-data.service', () => ({ UserDataService: class {} }));

describe('AppComponent', () => {
  const configure = async () => {
    const uiService = createUiServiceMock();
    const productsService = createProductsServiceMock();
    const recipiesService = createRecipiesServiceMock();
    const userDataService = createUserDataServiceMock();
    const authService = createAuthServiceMock();
    const commentsService = createCommentsServiceMock();
    const dialogsService = createDialogsServiceMock();
    const layoutService = createLayoutServiceMock();
    const uiServiceMock = uiService;
    const router = createRouterMock();
    await TestBed.configureTestingModule({
      declarations: [AppComponent],
      imports: [CommonModule],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [
        { provide: UiService, useValue: uiService },
        { provide: ProductsService, useValue: productsService },
        { provide: RecipiesService, useValue: recipiesService },
        { provide: UserDataService, useValue: userDataService },
        { provide: CommentsService, useValue: commentsService },
        { provide: AuthService, useValue: authService },
        { provide: DialogsService, useValue: dialogsService },
        { provide: Router, useValue: router },
        { provide: LayoutService, useValue: layoutService },
      ],
    }).compileComponents();
    return {
      fixture: TestBed.createComponent(AppComponent),
      authService,
      productsService,
      recipiesService,
      commentsService,
      dialogsService,
      layoutService,
      uiService: uiServiceMock,
      router,
    };
  };

  beforeEach(() => {
    firebaseAuth.observer = undefined;
    firebaseAuth.onAuthStateChanged.mockImplementation(callback => {
      firebaseAuth.observer = callback;
      return vi.fn();
    });
    firebaseAuth.getAuth.mockReturnValue({ onAuthStateChanged: firebaseAuth.onAuthStateChanged });
    vi.mocked(initializeApp).mockClear();
    vi.mocked(getAuth).mockClear();
  });

  it('renders through the shared harness without real dependencies', async () => {
    const { fixture, productsService, recipiesService } = await configure();

    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('ion-app')).toBeTruthy();
    expect(productsService.loadProducts).toHaveBeenCalledOnce();
    expect(recipiesService.loadRecipies).toHaveBeenCalledOnce();
  });

  it('initializes Firebase and loads startup data in the existing order', async () => {
    const {
      fixture,
      commentsService,
      productsService,
      recipiesService,
      layoutService,
    } = await configure();

    fixture.detectChanges();
    await fixture.whenStable();

    expect(initializeApp).toHaveBeenCalledOnce();
    expect(initializeApp).toHaveBeenCalledWith(fixture.componentInstance.firebaseConfig);
    expect(getAuth).toHaveBeenCalledOnce();
    expect(commentsService.loadComments).toHaveBeenCalledOnce();
    expect(productsService.loadProducts).toHaveBeenCalledOnce();
    expect(recipiesService.loadRecipies).toHaveBeenCalledOnce();
    expect(commentsService.loadComments.mock.invocationCallOrder[0])
      .toBeLessThan(productsService.loadProducts.mock.invocationCallOrder[0]);
    expect(productsService.loadProducts.mock.invocationCallOrder[0])
      .toBeLessThan(recipiesService.loadRecipies.mock.invocationCallOrder[0]);
    expect(layoutService.trackOrientationChange).toHaveBeenCalledOnce();
    expect(fixture.componentInstance.isAuthCheckComplete).toBe(false);
    firebaseAuth.observer?.(null);
    expect(fixture.componentInstance.isAuthCheckComplete).toBe(true);
  });

  it('tracks only completed route changes and handles logout via AuthService', async () => {
    const { fixture, router, uiService, authService, dialogsService } = await configure();
    fixture.detectChanges();

    router.emitNavigationStart('/tabs/calendar');
    expect(uiService.setCurrentRoute).not.toHaveBeenCalled();
    router.emitNavigationEnd('/tabs/calendar');
    expect(router.url).toBe('/tabs/calendar');
    expect(uiService.setCurrentRoute).toHaveBeenCalledWith('/tabs/calendar');

    fixture.componentInstance.logout();
    expect(authService.logoutUser).toHaveBeenCalledOnce();
    expect(dialogsService.openConfirmationDialog).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('currently leaves the router event subscription active after component destruction', async () => {
    const { fixture, router, uiService } = await configure();
    fixture.detectChanges();

    fixture.destroy();
    router.emitNavigationEnd('/after-destroy');

    expect(uiService.setCurrentRoute).toHaveBeenCalledWith('/after-destroy');
  });

  it('dispatches every auth observer emission and leaves navigation to consumers', async () => {
    const { fixture, authService, router } = await configure();
    fixture.componentInstance.subscribeIsLoggedIn();
    const observer = firebaseAuth.observer;
    expect(observer).toBeTypeOf('function');
    const user: FirebaseUserMock = { email: 'observer@example.com', uid: 'observer-user' };

    observer!(user);
    observer!(user);
    observer!({ email: null, uid: 'unexpected-email-less' });
    observer!(null);
    observer!(null);

    expect(fixture.componentInstance.isAuthCheckComplete).toBe(true);
    expect(fixture.componentInstance.isLoggedIn).toBe(false);
    expect(authService.processIsLoggedIn).toHaveBeenNthCalledWith(1, user);
    expect(authService.processIsLoggedIn).toHaveBeenNthCalledWith(2, user);
    expect(authService.processIsLoggedIn).toHaveBeenNthCalledWith(3, {
      email: null,
      uid: 'unexpected-email-less',
    });
    expect(authService.processIsNotLoggedIn).toHaveBeenCalledTimes(2);
    expect(router.navigate).not.toHaveBeenCalled();
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });
});
