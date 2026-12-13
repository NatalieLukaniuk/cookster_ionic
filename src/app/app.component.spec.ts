import { CommonModule } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';

import { CommentsService } from './comments/comments.service';
import { DialogsService } from './services/dialogs.service';
import { AuthService } from './services/auth.service';
import { LayoutService } from './services/layout.service';
import { ProductsService } from './services/products.service';
import { RecipiesService } from './services/recipies.service';
import { UiService } from './services/ui.service';
import { UserDataService } from './services/user-data.service';
import { AppComponent } from './app.component';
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

vi.mock('firebase/app', () => ({
  initializeApp: vi.fn(),
}));
vi.mock('firebase/auth', () => ({
  getAuth: vi.fn(() => ({
    onAuthStateChanged: vi.fn((callback: (user: null) => void) => {
      callback(null);
    }),
  })),
}));

vi.mock('./comments/comments.service', () => ({ CommentsService: class {} }));
vi.mock('./services/dialogs.service', () => ({ DialogsService: class {} }));
vi.mock('./services/auth.service', () => ({ AuthService: class {} }));
vi.mock('./services/layout.service', () => ({ LayoutService: class {} }));
vi.mock('./services/products.service', () => ({ ProductsService: class {} }));
vi.mock('./services/recipies.service', () => ({ RecipiesService: class {} }));
vi.mock('./services/ui.service', () => ({ UiService: class {} }));
vi.mock('./services/user-data.service', () => ({ UserDataService: class {} }));

describe('AppComponent', () => {
  it('renders through the shared harness without real dependencies', async () => {
    const uiService = createUiServiceMock();
    const productsService = createProductsServiceMock();
    const recipiesService = createRecipiesServiceMock();
    const userDataService = createUserDataServiceMock();

    await TestBed.configureTestingModule({
      declarations: [AppComponent],
      imports: [CommonModule],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [
        { provide: UiService, useValue: uiService },
        { provide: ProductsService, useValue: productsService },
        { provide: RecipiesService, useValue: recipiesService },
        { provide: UserDataService, useValue: userDataService },
        { provide: CommentsService, useValue: createCommentsServiceMock() },
        { provide: AuthService, useValue: createAuthServiceMock() },
        { provide: DialogsService, useValue: createDialogsServiceMock() },
        { provide: Router, useValue: createRouterMock() },
        { provide: LayoutService, useValue: createLayoutServiceMock() },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('ion-app')).toBeTruthy();
    expect(productsService.loadProducts).toHaveBeenCalledOnce();
    expect(recipiesService.loadRecipies).toHaveBeenCalledOnce();
  });
});
