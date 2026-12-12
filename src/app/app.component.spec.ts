import { CommonModule } from '@angular/common';
import { CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { NEVER, of } from 'rxjs';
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

vi.mock('./comments/comments.service', () => ({ CommentsService: class {} }));
vi.mock('./services/dialogs.service', () => ({ DialogsService: class {} }));
vi.mock('./services/auth.service', () => ({ AuthService: class {} }));
vi.mock('./services/layout.service', () => ({ LayoutService: class {} }));
vi.mock('./services/products.service', () => ({ ProductsService: class {} }));
vi.mock('./services/recipies.service', () => ({ RecipiesService: class {} }));
vi.mock('./services/ui.service', () => ({ UiService: class {} }));
vi.mock('./services/user-data.service', () => ({ UserDataService: class {} }));

describe('AppComponent', () => {
  beforeEach(async () => {
    const loading = signal(false).asReadonly();
    const message = signal<string | null>(null).asReadonly();
    const loaded = signal(false).asReadonly();
    const userRole = signal(null).asReadonly();
    const isUserLoggedIn = signal(false).asReadonly();

    await TestBed.configureTestingModule({
      declarations: [AppComponent],
      imports: [CommonModule],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [
        {
          provide: UiService,
          useValue: {
            getIsLoading: loading,
            getIsError: message,
            getIsSuccessMessage: message,
            resetError: vi.fn(),
            dismissSuccessMessage: vi.fn(),
          },
        },
        {
          provide: ProductsService,
          useValue: {
            getProducts: signal([]).asReadonly(),
            getIsProductsLoaded: loaded,
            loadProducts: vi.fn(() => of([])),
          },
        },
        {
          provide: RecipiesService,
          useValue: {
            getRecipies: signal([]).asReadonly(),
            getIsRecipiesLoaded: loaded,
            loadRecipies: vi.fn(() => of([])),
          },
        },
        {
          provide: UserDataService,
          useValue: { userRole, isUserLoggedIn },
        },
        { provide: CommentsService, useValue: { loadComments: vi.fn() } },
        { provide: AuthService, useValue: {} },
        { provide: DialogsService, useValue: { presentInfoToast: vi.fn() } },
        { provide: Router, useValue: { events: NEVER } },
        { provide: LayoutService, useValue: { trackOrientationChange: vi.fn() } },
      ],
    }).compileComponents();
  });

  it('creates the application component', () => {
    const fixture = TestBed.createComponent(AppComponent);

    expect(fixture.componentInstance).toBeTruthy();
  });
});
