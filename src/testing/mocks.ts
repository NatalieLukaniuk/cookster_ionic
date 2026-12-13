import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  ElementRef,
  forwardRef,
  NgZone,
  Signal,
  WritableSignal,
  computed,
  signal,
  Type,
} from '@angular/core';
import type { GestureConfig, GestureDetail } from '@ionic/angular';
import type { ItemReorderEventDetail } from '@ionic/angular';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  ActivatedRouteSnapshot,
  NavigationEnd,
  NavigationStart,
  provideRouter,
  Router,
  RouterModule,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { Title } from '@angular/platform-browser';
import { HttpClient } from '@angular/common/http';
import {
  ControlValueAccessor,
  FormControl,
  FormGroup,
  NG_VALUE_ACCESSOR,
  UntypedFormControl,
  UntypedFormGroup,
} from '@angular/forms';
import { Observable, Subject, BehaviorSubject, map, of } from 'rxjs';
import { expect, vi } from 'vitest';
import { afterEach } from 'vitest';
import { defaultPrefs, Role, User, UserMappingItem } from 'src/app/models/auth.models';
import { FamilyMember, Preferences } from 'src/app/models/auth.models';
import { CalendarComment, CalendarRecipyInDatabase_Reworked, RecipyForCalendar_Reworked } from 'src/app/models/calendar.models';
import { Comment } from 'src/app/models/comments.models';
import { Filters, RecipySorting, RecipySortingDirection } from 'src/app/models/filters.models';
import {
  Complexity,
  DishType,
  DraftRecipy,
  Ingredient,
  MeasuringUnit,
  NewRecipy,
  Product,
  ProductType,
  PreparationStep,
  Recipy,
  RecipyCollection,
} from 'src/app/models/recipies.models';
import { ShoppingList } from 'src/app/models/shopping-list.models';
import type { ShoppingListTimestamp } from 'src/app/services/shopping-list.service';

export interface IonModalMock<T = unknown> {
  present: ReturnType<typeof vi.fn<() => Promise<void>>>;
  dismiss: ReturnType<typeof vi.fn<(data?: T | null, role?: string) => Promise<boolean>>>;
}

export function createIonModalMock<T = unknown>(): IonModalMock<T> {
  return {
    present: vi.fn(async () => undefined),
    dismiss: vi.fn(async () => true),
  };
}

export function emitIonicEvent<T>(type: string, detail: T): CustomEvent<T> {
  return new CustomEvent<T>(type, { detail, bubbles: true, composed: true });
}

export function createItemReorderEventFixture(
  from: number,
  to: number,
): CustomEvent<ItemReorderEventDetail> {
  return emitIonicEvent('ionItemReorder', {
    from,
    to,
    complete: vi.fn(() => undefined),
  });
}

export function emitIonInputEvent(value: string | null): CustomEvent<{ value: string | null }> {
  return emitIonicEvent('ionInput', { value });
}

export interface InfiniteScrollEventMock {
  complete: ReturnType<typeof vi.fn<() => void>>;
  target: { complete: ReturnType<typeof vi.fn<() => void>> };
}

export function createInfiniteScrollEventMock(): InfiniteScrollEventMock {
  const complete = vi.fn<() => void>();
  const targetComplete = vi.fn<() => void>();
  return { complete, target: { complete: targetComplete } };
}

export function expectInfiniteScrollDisabled(actual: boolean, expected: boolean): void {
  expect(actual).toBe(expected);
}

export function createScrollEventMock(scrollTop: number): CustomEvent<{ scrollTop: number }> {
  return emitIonicEvent('ionScroll', { scrollTop });
}

export function createIonContentMock() {
  return {
    scrollEvents: true,
    scrollToTop: vi.fn(async () => undefined),
    scrollToPoint: vi.fn(async (_x: number | null, _y: number, _duration?: number) => undefined),
  };
}

export interface OverlayEventMock<T = unknown> {
  role: string;
  data: T | undefined;
}

export interface ModalControllerMock<T = unknown> {
  create: ReturnType<typeof vi.fn<(options?: unknown) => Promise<OverlayMock<T>>>>;
  dismiss: ReturnType<typeof vi.fn<(data?: T | null, role?: string) => Promise<boolean>>>;
  overlay: OverlayMock<T>;
  setDismissResult: (role: string, data?: T) => void;
}

export interface OverlayMock<T = unknown> {
  present: ReturnType<typeof vi.fn>;
  dismiss: ReturnType<typeof vi.fn>;
  onWillDismiss: ReturnType<typeof vi.fn>;
  onDidDismiss: ReturnType<typeof vi.fn>;
  setDismissResult: (role: string, data?: T) => void;
  setPresentError: (error?: unknown) => void;
}

export function createOverlayMock<T = unknown>(
  options: { role?: string; data?: T; presentError?: unknown } = {},
): OverlayMock<T> {
  let result: OverlayEventMock<T> = {
    role: options.role ?? 'confirm',
    data: options.data,
  };
  let presentError = options.presentError;

  return {
    present: vi.fn(async () => {
      if (presentError !== undefined) {
        throw presentError;
      }
    }),
    dismiss: vi.fn(async (role?: string, data?: T) => {
      result = { role: role ?? result.role, data: data ?? result.data };
      return true;
    }),
    onWillDismiss: vi.fn(async () => ({ ...result })),
    onDidDismiss: vi.fn(async () => ({ ...result })),
    setDismissResult: (role, data) => {
      result = { role, data };
    },
    setPresentError: (error = new Error('Overlay presentation failed')) => {
      presentError = error;
    },
  };
}

const withOverrides = <T extends object>(defaults: T, overrides: Partial<T>): T => ({
  ...defaults,
  ...overrides,
});

@Component({
  selector: 'ion-input',
  template: '',
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => MockIonInputComponent),
    multi: true,
  }],
})
export class MockIonInputComponent implements ControlValueAccessor {
  value: unknown = null;
  isDisabled = false;
  private onChange: (value: unknown) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(value: unknown): void {
    this.value = value;
  }

  registerOnChange(fn: (value: unknown) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isDisabled = isDisabled;
  }

  dispatchValue(value: unknown): void {
    this.value = value;
    this.onChange(value);
    this.onTouched();
  }
}

export interface UntypedFormControlEvent {
  control: UntypedFormControl;
  value: unknown;
}

export function emitUntypedFormControlEvent(
  control: UntypedFormControl,
  value: unknown,
): UntypedFormControlEvent {
  control.setValue(value);
  return { control, value };
}

export interface UntypedFormGroupEvent<T extends Record<string, unknown>> {
  group: UntypedFormGroup;
  value: T;
}

export function emitUntypedFormGroupEvent<T extends Record<string, unknown>>(
  group: UntypedFormGroup,
  value: T,
): UntypedFormGroupEvent<T> {
  group.patchValue(value);
  return { group, value: { ...group.value } as T };
}

export interface CredentialsFormControls {
  username: FormControl<string>;
  password: FormControl<string>;
}

export function createCredentialsFormFixture(
  overrides: Partial<{ username: string; password: string }> = {},
): FormGroup<CredentialsFormControls> {
  const credentials = {
    username: 'test@example.com',
    password: 'secret1',
    ...overrides,
  };
  return new FormGroup<CredentialsFormControls>({
    username: new FormControl(credentials.username, { nonNullable: true }),
    password: new FormControl(credentials.password, { nonNullable: true }),
  });
}

export function createLongRunScriptMock<TInput, TResult>(
  script: (input: TInput) => TResult,
): ReturnType<typeof vi.fn<(input: TInput) => TResult>> {
  return vi.fn<(input: TInput) => TResult>(script);
}

export function setComponentInputs<T extends object>(
  fixture: ComponentFixture<T>,
  inputs: Partial<T>,
): ComponentFixture<T> {
  for (const [name, value] of Object.entries(inputs)) {
    fixture.componentRef.setInput(name, value);
  }
  fixture.detectChanges();
  return fixture;
}

export function createImageUrlFixture(path = 'recipe-1.jpg'): string {
  return `https://example.test/images/${path}`;
}

export function createUploadedFileResultFixture(
  url = createImageUrlFixture(),
): string {
  return url;
}

export function createImageBlobFixture(
  contents = 'image-data',
  type = 'image/png',
): Blob {
  return new Blob([contents], { type });
}

export interface UiServiceMock {
  isLoading: WritableSignal<boolean>;
  successMessage: WritableSignal<string | null>;
  error: WritableSignal<string | null>;
  isSidebarOpen: WritableSignal<boolean>;
  currentRoute: WritableSignal<string>;
  previousRoute: WritableSignal<string>;
  getIsLoading: Signal<boolean>;
  getIsSuccessMessage: Signal<string | null>;
  getIsError: Signal<string | null>;
  getIsSidebarOpen: Signal<boolean>;
  getCurrentRoute: Signal<string>;
  getPreviousRoute: Signal<string>;
  setCurrentRoute: ReturnType<typeof vi.fn<(route: string) => void>>;
  setIsLoadingTrue: ReturnType<typeof vi.fn<() => void>>;
  setIsLoadingFalse: ReturnType<typeof vi.fn<() => void>>;
  showSuccessMessage: ReturnType<typeof vi.fn<(message: string) => void>>;
  dismissSuccessMessage: ReturnType<typeof vi.fn<() => void>>;
  setError: ReturnType<typeof vi.fn<(message: string) => void>>;
  resetError: ReturnType<typeof vi.fn<() => void>>;
  setIsSidebarOpen: ReturnType<typeof vi.fn<(isOpen: boolean) => void>>;
}

export function createUiServiceMock(overrides: Partial<UiServiceMock> = {}): UiServiceMock {
  const isLoading = signal(false);
  const successMessage = signal<string | null>(null);
  const error = signal<string | null>(null);
  const isSidebarOpen = signal(false);
  const currentRoute = signal('');
  const previousRoute = signal('');
  return withOverrides({
    isLoading,
    successMessage,
    error,
    isSidebarOpen,
    currentRoute,
    previousRoute,
    getIsLoading: isLoading.asReadonly(),
    getIsSuccessMessage: successMessage.asReadonly(),
    getIsError: error.asReadonly(),
    getIsSidebarOpen: isSidebarOpen.asReadonly(),
    getCurrentRoute: currentRoute.asReadonly(),
    getPreviousRoute: previousRoute.asReadonly(),
    setCurrentRoute: vi.fn<(route: string) => void>(route => currentRoute.set(route)),
    setIsLoadingTrue: vi.fn(() => isLoading.set(true)),
    setIsLoadingFalse: vi.fn(() => isLoading.set(false)),
    showSuccessMessage: vi.fn<(message: string) => void>(message => successMessage.set(message)),
    dismissSuccessMessage: vi.fn(() => successMessage.set(null)),
    setError: vi.fn<(message: string) => void>(message => error.set(message)),
    resetError: vi.fn(() => error.set(null)),
    setIsSidebarOpen: vi.fn<(isOpen: boolean) => void>(isOpen => isSidebarOpen.set(isOpen)),
  }, overrides);
}

export function createLayoutServiceMock(overrides: Record<string, unknown> = {}) {
  const landscape$ = new Subject<boolean>();
  return withOverrides({
    landscape$,
    trackOrientationChange: vi.fn(),
    onOrientationChange: vi.fn(),
    getIsLandscape: vi.fn(() => landscape$.asObservable()),
    getIsBigScreen: vi.fn(() => false),
    getIsWideScreen: vi.fn(() => false),
    getIsHighScreen: vi.fn(() => false),
    getIsTablet: vi.fn(() => false),
    getIsDesktop: vi.fn(() => false),
    getIsMobile: vi.fn(() => true),
  }, overrides);
}

export interface ProductsServiceMock {
  products: WritableSignal<Product[]>;
  sortedProducts: WritableSignal<Product[]>;
  isProductsLoaded: WritableSignal<boolean>;
  ingredientsToAdd: WritableSignal<string[]>;
  getProducts: Signal<Product[]>;
  getSortedProducts: Signal<Product[]>;
  getIsProductsLoaded: Signal<boolean>;
  getIngredientsToAdd: Signal<string[]>;
  getProductById: (id: string) => Product | undefined;
  getProductByName: (name: string) => Product | undefined;
  getProductIdByName: (name: string) => string;
  loadProducts: ReturnType<typeof vi.fn<() => Observable<Product[]>>>;
  addNewProduct: ReturnType<typeof vi.fn<(product: Partial<Product>) => void>>;
  updateProduct: ReturnType<typeof vi.fn<(product: Product) => Observable<Product | null>>>;
}

export function createProductsServiceMock(overrides: Partial<ProductsServiceMock> = {}): ProductsServiceMock {
  const products = signal<Product[]>([]);
  const sortedProducts = signal<Product[]>([]);
  const isProductsLoaded = signal(false);
  const ingredientsToAdd = signal<string[]>([]);
  return withOverrides({
    products,
    sortedProducts,
    isProductsLoaded,
    ingredientsToAdd,
    getProducts: products.asReadonly(),
    getSortedProducts: sortedProducts.asReadonly(),
    getIsProductsLoaded: isProductsLoaded.asReadonly(),
    getIngredientsToAdd: ingredientsToAdd.asReadonly(),
    getProductById: vi.fn((id: string) => products().find(product => product.id === id)),
    getProductByName: vi.fn((name: string) => products().find(product => product.name === name)),
    getProductIdByName: vi.fn((name: string) => products().find(
      product => product.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
    )?.id ?? ''),
    loadProducts: vi.fn((): Observable<Product[]> => of([])),
    addNewProduct: vi.fn<(product: Partial<Product>) => void>(),
    updateProduct: vi.fn<(product: Product) => Observable<Product | null>>(() => of(null)),
  }, overrides);
}

export function createRecipiesServiceMock(overrides: Record<string, unknown> = {}) {
  const recipies = signal<Recipy[]>([]);
  const isRecipiesLoaded = signal(false);
  const missingIngredients = signal<string[]>([]);
  const noShowIds = signal<string[]>([]);
  return withOverrides({
    recipies,
    isRecipiesLoaded,
    missingIngredientsState: missingIngredients,
    noShowIds,
    setRecipies: (next: Recipy[]) => recipies.set(structuredClone(next)),
    resetRecipies: () => recipies.set([]),
    getRecipies: recipies.asReadonly(),
    $recipies: recipies.asReadonly(),
    $allRecipies: recipies.asReadonly(),
    setNoShowIds: (next: string[]) => noShowIds.set([...next]),
    $noShowIds: noShowIds.asReadonly(),
    recipiesInRandomOrder: computed(() => recipies()),
    recipiesWithFilterEnabled: computed(() => recipies()),
    recipiesWithFilterEnabledCount: computed(() => recipies().length),
    hiddenRecipies: computed(() => recipies().filter(recipe => noShowIds().includes(recipe.id))),
    getIsRecipiesLoaded: isRecipiesLoaded.asReadonly(),
    missingIngredients: missingIngredients.asReadonly(),
    loadRecipies: vi.fn((): Observable<Recipy[]> => of([])),
    updateRecipy: vi.fn((): Observable<Recipy | null> => of(null)),
    addNewRecipy: vi.fn((): Observable<Recipy | null> => of(null)),
    loadNewIngredients: vi.fn(),
  }, overrides);
}

export interface UserDataServiceMock {
  currentUser: WritableSignal<User | null>;
  isUserLoggedIn: Signal<boolean>;
  isAdmin: Signal<boolean>;
  userId: Signal<string | null>;
  userEmail: Signal<string | null>;
  userShoppingLists: Signal<ShoppingList[]>;
  userImg: Signal<string | null>;
  userRole: Signal<Role | null>;
  userRecipeCollections: Signal<RecipyCollection[]>;
  userDraftRecipies: Signal<DraftRecipy[]>;
  userPreferences: Signal<Preferences | null>;
  userFamily: Signal<FamilyMember[]>;
  userPlannedRecipies: Signal<CalendarRecipyInDatabase_Reworked[]>;
  userPlannedComments: Signal<CalendarComment[]>;
  setCurrentUser: ReturnType<typeof vi.fn<(user: User) => void>>;
  resetCurrentUser: ReturnType<typeof vi.fn<() => void>>;
  updatePreferences: ReturnType<typeof vi.fn<(preferences: Preferences) => void>>;
  updateNoShowRecipies: ReturnType<typeof vi.fn<(ids: string[]) => void>>;
  updateFamily: ReturnType<typeof vi.fn<(family: FamilyMember[]) => void>>;
  createCollection: ReturnType<typeof vi.fn<(name: string) => void>>;
  updateCollections: ReturnType<typeof vi.fn<(collections: RecipyCollection[]) => void>>;
  updateShoppingLists: ReturnType<typeof vi.fn<(lists: ShoppingList[]) => void>>;
  addDraftRecipy: ReturnType<typeof vi.fn<(recipy: DraftRecipy) => void>>;
  updateDraftRecipy: ReturnType<typeof vi.fn<(recipy: DraftRecipy, order: number) => void>>;
  deleteDraftRecipy: ReturnType<typeof vi.fn<(index: number) => void>>;
  addRecipyToCalendar: ReturnType<typeof vi.fn<(recipy: RecipyForCalendar_Reworked) => void>>;
  addCommentToCalendar: ReturnType<typeof vi.fn<(comment: string, date: Date, isReminder: boolean) => void>>;
  updateCommentInCalendar: ReturnType<typeof vi.fn<(previous: CalendarComment, next: CalendarComment) => void>>;
  removeCommentFromCalendar: ReturnType<typeof vi.fn<(comment: CalendarComment) => void>>;
  updateRecipyInCalendar: ReturnType<typeof vi.fn<(previous: RecipyForCalendar_Reworked, next: RecipyForCalendar_Reworked) => void>>;
  removeRecipyFromCalendar: ReturnType<typeof vi.fn<(recipy: RecipyForCalendar_Reworked) => void>>;
  removePlannedRecipiesOlderThan: ReturnType<typeof vi.fn<(date: Date) => void>>;
}

export function createUserDataServiceMock(overrides: Partial<UserDataServiceMock> = {}): UserDataServiceMock {
  const currentUser = signal<User | null>(null);
  return withOverrides({
    currentUser,
    isUserLoggedIn: computed(() => !!currentUser()),
    isAdmin: computed(() => currentUser()?.role === Role.Admin),
    userId: computed(() => currentUser()?.id ?? null),
    userEmail: computed(() => currentUser()?.email ?? null),
    userShoppingLists: computed(() => currentUser()?.shoppingLists ?? []),
    userImg: computed(() => currentUser()?.img ?? null),
    userRole: computed(() => currentUser()?.role ?? null),
    userRecipeCollections: computed(() => currentUser()?.collections ?? []),
    userDraftRecipies: computed(() => currentUser()?.draftRecipies ?? []),
    userPreferences: computed(() => currentUser()?.preferences ?? null),
    userFamily: computed(() => currentUser()?.family ?? []),
    userPlannedRecipies: computed(() => currentUser()?.plannedRecipies ?? []),
    userPlannedComments: computed(() => currentUser()?.plannedComments ?? []),
    setCurrentUser: vi.fn<(user: User) => void>(user => currentUser.set(user)),
    resetCurrentUser: vi.fn(() => currentUser.set(null)),
    updatePreferences: vi.fn<(preferences: Preferences) => void>(),
    updateNoShowRecipies: vi.fn<(ids: string[]) => void>(),
    updateFamily: vi.fn<(family: FamilyMember[]) => void>(),
    createCollection: vi.fn<(name: string) => void>(),
    updateCollections: vi.fn<(collections: RecipyCollection[]) => void>(),
    updateShoppingLists: vi.fn<(lists: ShoppingList[]) => void>(),
    addDraftRecipy: vi.fn<(recipy: DraftRecipy) => void>(),
    updateDraftRecipy: vi.fn<(recipy: DraftRecipy, order: number) => void>(),
    deleteDraftRecipy: vi.fn<(index: number) => void>(),
    addRecipyToCalendar: vi.fn<(recipy: RecipyForCalendar_Reworked) => void>(),
    addCommentToCalendar: vi.fn<(comment: string, date: Date, isReminder: boolean) => void>(),
    updateCommentInCalendar: vi.fn<(previous: CalendarComment, next: CalendarComment) => void>(),
    removeCommentFromCalendar: vi.fn<(comment: CalendarComment) => void>(),
    updateRecipyInCalendar: vi.fn<(previous: RecipyForCalendar_Reworked, next: RecipyForCalendar_Reworked) => void>(),
    removeRecipyFromCalendar: vi.fn<(recipy: RecipyForCalendar_Reworked) => void>(),
    removePlannedRecipiesOlderThan: vi.fn<(date: Date) => void>(),
  }, overrides);
}

export function createUserServiceMock(overrides: Record<string, unknown> = {}) {
  const allUsers = signal<User[] | undefined>(undefined);
  const userAtFirebaseAuth = signal<User | undefined>(undefined);
  const allUsersMapping = signal<UserMappingItem[]>([]);
  const currentUserId = signal<string | null>(null);
  const mock = withOverrides({
    allUsersState: allUsers,
    userAtFirebaseAuthState: userAtFirebaseAuth,
    allUsersMappingState: allUsersMapping,
    currentUserId,
    $currentUserId: currentUserId.asReadonly(),
    getUserData: vi.fn(),
    getCurrentUserData: vi.fn(),
    addUser: vi.fn(),
  }, overrides);

  Object.defineProperties(mock, {
    allUsers: {
      configurable: true,
      get: () => allUsers(),
      set: (users: User[] | undefined) => allUsers.set(users),
    },
    userAtFirebaseAuth: {
      configurable: true,
      get: () => userAtFirebaseAuth(),
      set: (user: User | undefined) => userAtFirebaseAuth.set(user),
    },
    allUsersMapping: {
      configurable: true,
      get: () => allUsersMapping(),
      set: (mapping: UserMappingItem[]) => allUsersMapping.set(mapping),
    },
  });

  return mock;
}

export function createAuthServiceMock(overrides: Record<string, unknown> = {}) {
  return withOverrides({
    registerUser: vi.fn(),
    loginUser: vi.fn(),
    logoutUser: vi.fn(),
    processIsLoggedIn: vi.fn(),
    processIsNotLoggedIn: vi.fn(),
  }, overrides);
}

export interface FiltersServiceMock {
  currentFilters: WritableSignal<Filters>;
  search: Signal<string>;
  isShowWidgetState: WritableSignal<boolean>;
  getCurrentFilters: Signal<Filters>;
  isShowWidget: Signal<boolean>;
  clearSearch$: Subject<void>;
  clearSearch: ReturnType<typeof vi.fn<() => void>>;
  toggleIngredsToshow: ReturnType<typeof vi.fn<(id: string) => void>>;
  toggleIngredsToNotshow: ReturnType<typeof vi.fn<(id: string) => void>>;
  toggleTagToShow: ReturnType<typeof vi.fn<(tag: number) => void>>;
  toggleTagToExclude: ReturnType<typeof vi.fn<(tag: number) => void>>;
  toggleCollectionToShow: ReturnType<typeof vi.fn<(name: string) => void>>;
  toggleSearch: ReturnType<typeof vi.fn<(search: string) => void>>;
  toggleSorting: ReturnType<typeof vi.fn<(sorting: RecipySorting) => void>>;
  toggleSortingDirection: ReturnType<typeof vi.fn<() => void>>;
  resetSortingToDefault: ReturnType<typeof vi.fn<() => void>>;
  resetFilters: ReturnType<typeof vi.fn<() => void>>;
  setFilters: ReturnType<typeof vi.fn<(filters: Filters) => void>>;
}

export function createFiltersServiceMock(
  overrides: Partial<FiltersServiceMock> = {},
): FiltersServiceMock {
  const currentFilters = signal<Filters>(makeFilters());
  const isShowWidgetState = signal(false);
  const search = computed(() => currentFilters().search);
  const isShowWidget = computed(() => {
    const filters = currentFilters();
    return !!(
      filters.ingredientsToInclude.length ||
      filters.ingredientsToExclude.length ||
      filters.tagsToShow.length ||
      filters.tagsToExclude.length ||
      filters.maxPrepTime ||
      filters.collectionsToInclude.length ||
      filters.search.length ||
      filters.sorting !== RecipySorting.Default ||
      filters.sortingDirection !== RecipySortingDirection.SmallToBig
    );
  });
  return withOverrides({
    currentFilters,
    search,
    isShowWidgetState,
    getCurrentFilters: currentFilters.asReadonly(),
    isShowWidget,
    clearSearch$: new Subject<void>(),
    clearSearch: vi.fn(() => {
      currentFilters.update(filters => ({ ...filters, search: '' }));
    }),
    toggleIngredsToshow: vi.fn<(id: string) => void>(),
    toggleIngredsToNotshow: vi.fn<(id: string) => void>(),
    toggleTagToShow: vi.fn<(tag: number) => void>(),
    toggleTagToExclude: vi.fn<(tag: number) => void>(),
    toggleCollectionToShow: vi.fn<(name: string) => void>(),
    toggleSearch: vi.fn((nextSearch: string) => currentFilters.update(filters => ({
      ...filters,
      search: nextSearch,
    })),
    ),
    toggleSorting: vi.fn<(sorting: RecipySorting) => void>(),
    toggleSortingDirection: vi.fn<() => void>(),
    resetSortingToDefault: vi.fn<() => void>(),
    resetFilters: vi.fn(() => currentFilters.set(makeFilters())),
    setFilters: vi.fn((nextFilters: Filters) => currentFilters.set(structuredClone(nextFilters))),
  }, overrides);
}

export interface DataMappingServiceMock {
  getIngredientText: ReturnType<typeof vi.fn<(ingredient: Ingredient) => string>>;
  getProductNameById: ReturnType<typeof vi.fn<(id: string) => string>>;
  getProductIdByName: ReturnType<typeof vi.fn<(name: string) => string>>;
  getProductById: ReturnType<typeof vi.fn<(id: string) => Product | undefined>>;
  getDefaultMU: ReturnType<typeof vi.fn<(id: string) => MeasuringUnit>>;
  getIsIngredientInDB: ReturnType<typeof vi.fn<(id: string) => Product | undefined>>;
  getIsIngredientIncludedInAmountCalculation: ReturnType<
    typeof vi.fn<(ingredient: Ingredient, isDrinkOrSoup: boolean) => boolean>
  >;
  getCoeficient: ReturnType<
    typeof vi.fn<(
      ingredients: Ingredient[],
      portionsToServe: number,
      portionSize: number,
      isDrinkOrSoup: boolean,
    ) => number>
  >;
  getAmountChangeCoef: ReturnType<typeof vi.fn<(id: string) => number>>;
  transformToGr: ReturnType<
    typeof vi.fn<(id: string, amount: number, unit: MeasuringUnit) => number>
  >;
  countRecipyCalorificValue: ReturnType<typeof vi.fn<(ingredients: Ingredient[]) => number>>;
  countRecipyTotalCalories: ReturnType<typeof vi.fn<(ingredients: Ingredient[]) => number>>;
  getIngredientType: ReturnType<typeof vi.fn<(id: string) => ProductType>>;
}

export function createDataMappingServiceMock(
  overrides: Partial<DataMappingServiceMock> = {},
): DataMappingServiceMock {
  return withOverrides({
    getIngredientText: vi.fn((_ingredient: Ingredient) => 'Ingredient'),
    getProductNameById: vi.fn((_id: string) => 'Product'),
    getProductIdByName: vi.fn((_name: string) => 'product-1'),
    getProductById: vi.fn((_id: string) => createProductFixture()),
    getDefaultMU: vi.fn((_id: string) => MeasuringUnit.gr),
    getIsIngredientInDB: vi.fn((_id: string) => createProductFixture()),
    getIsIngredientIncludedInAmountCalculation: vi.fn(
      (_ingredient: Ingredient, _isDrinkOrSoup: boolean) => true,
    ),
    getCoeficient: vi.fn(
      (_ingredients: Ingredient[], _portionsToServe: number, _portionSize: number, _isDrinkOrSoup: boolean) => 1,
    ),
    getAmountChangeCoef: vi.fn((_id: string) => 1),
    transformToGr: vi.fn((_id: string, amount: number, _unit: MeasuringUnit) => amount),
    countRecipyCalorificValue: vi.fn((_ingredients: Ingredient[]) => 0),
    countRecipyTotalCalories: vi.fn((_ingredients: Ingredient[]) => 0),
    getIngredientType: vi.fn((_id: string) => ProductType.hardItem),
  }, overrides);
}

export function createCommentsServiceMock(overrides: Record<string, unknown> = {}) {
  return withOverrides({
    getComments: signal<Comment[] | null>(null).asReadonly(),
    loadComments: vi.fn(),
    deleteComment: vi.fn(() => of(undefined)),
    addComment: vi.fn(() => of({ name: 'comment-1' })),
    getCommentsByRecipyId: vi.fn(() => [] as Comment[]),
    buildCommentsTree: vi.fn(() => [] as Comment[]),
    sortCommentsByDate: vi.fn(() => 0),
  }, overrides);
}

export function createShoppingListServiceMock(overrides: Record<string, unknown> = {}) {
  const shoppingTimestamps = signal<ShoppingListTimestamp[]>([]);
  return withOverrides({
    shoppingTimestamps,
    shoppingListTimestamps: shoppingTimestamps.asReadonly(),
    setTimestamps: (timestamps: ShoppingListTimestamp[]) => shoppingTimestamps.set(structuredClone(timestamps)),
    resetTimestamps: () => shoppingTimestamps.set([]),
    updateShoppingList: vi.fn(),
    loadTimestamps: vi.fn(),
    updateTimeStamp: vi.fn(),
    sortListByTimestamps: vi.fn((lists: ShoppingList[]) => lists),
  }, overrides);
}

export interface DialogConfirmationOptions {
  confirmed?: boolean;
  error?: unknown;
}

export function createDialogsServiceMock(
  overrides: Record<string, unknown> = {},
  options: DialogConfirmationOptions = {},
) {
  let confirmationError = options.error;
  let confirmed = options.confirmed ?? true;
  const openConfirmationDialog = vi.fn(async () => {
    if (confirmationError !== undefined) throw confirmationError;
    return { role: confirmed ? 'confirm' : 'cancel', data: undefined };
  });

  return withOverrides({
    presentActionSheet: vi.fn(async () => ({ role: 'confirm', data: undefined })),
    openConfirmationDialog,
    presentInfoToast: vi.fn(async () => undefined),
    presentInfoToastWithDismiss: vi.fn(async () => undefined),
    openModal: vi.fn(async () => undefined),
    setConfirmationResult: (nextConfirmed: boolean) => {
      confirmed = nextConfirmed;
      confirmationError = undefined;
    },
    setConfirmationError: (error: unknown) => {
      confirmationError = error;
    },
  }, overrides);
}

export function createTableServiceMock(overrides: Record<string, unknown> = {}) {
  return withOverrides({
    buildTable: vi.fn(() => [] as string[][]),
    buildRecipyTable: vi.fn(() => [] as unknown[][]),
    buildProductsTable: vi.fn(() => [] as unknown[][]),
    getIngredientText: vi.fn(() => 'Ingredient'),
  }, overrides);
}

export function createAdminServiceMock(overrides: Record<string, unknown> = {}) {
  return withOverrides({
    $recipies: signal<Recipy[]>([]).asReadonly(),
    updateRecipiesOnDensityChange: vi.fn(),
    getRecipiesWithProductToUpdate: vi.fn(() => [] as Recipy[]),
    getShouldUpdateOnDensityChange: vi.fn(() => false),
    updateRecipy: vi.fn(),
  }, overrides);
}

export function createCalendarServiceMock(overrides: Record<string, unknown> = {}) {
  const openedRecipies = signal<RecipyForCalendar_Reworked[]>([]);
  return withOverrides({
    openedRecipies,
    getOpenedRecipies: openedRecipies.asReadonly(),
    setOpenedRecipies: (recipies: RecipyForCalendar_Reworked[]) => openedRecipies.set(structuredClone(recipies)),
    resetOpenedRecipies: () => openedRecipies.set([]),
    openRecipy: vi.fn(),
    closeRecipy: vi.fn(),
    updateOpenedRecipies: vi.fn(),
  }, overrides);
}

export function createSaveAsPdfServiceMock(overrides: Record<string, unknown> = {}) {
  return withOverrides({ captureScreen: vi.fn() }, overrides);
}

export interface AuthApiServiceMock {
  addUser$: Subject<{ name: string }>;
  updateUser$: Subject<User>;
  allUsers$: Subject<UserMappingItem[]>;
  addNewUser$: Subject<UserMappingItem[]>;
  user$: Subject<User>;
  addUser: ReturnType<typeof vi.fn<(user: Partial<User>) => Observable<{ name: string }>>>;
  updateUser: ReturnType<typeof vi.fn<(id: string, update: Partial<User>) => Observable<User>>>;
  getAllUsers: ReturnType<typeof vi.fn<() => Observable<UserMappingItem[]>>>;
  addNewUser: ReturnType<typeof vi.fn<(users: UserMappingItem[]) => Observable<UserMappingItem[]>>>;
  getUser: ReturnType<typeof vi.fn<(id: string) => Observable<User>>>;
}

export function createAuthApiServiceMock(overrides: Partial<AuthApiServiceMock> = {}): AuthApiServiceMock {
  const addUser$ = new Subject<{ name: string }>();
  const updateUser$ = new Subject<User>();
  const allUsers$ = new Subject<UserMappingItem[]>();
  const addNewUser$ = new Subject<UserMappingItem[]>();
  const user$ = new Subject<User>();
  return withOverrides({
    addUser$, updateUser$, allUsers$, addNewUser$, user$,
    addUser: vi.fn<(user: Partial<User>) => Observable<{ name: string }>>(() => addUser$.asObservable()),
    updateUser: vi.fn<(id: string, update: Partial<User>) => Observable<User>>(() => updateUser$.asObservable()),
    getAllUsers: vi.fn((): Observable<UserMappingItem[]> => allUsers$.asObservable()),
    addNewUser: vi.fn<(users: UserMappingItem[]) => Observable<UserMappingItem[]>>(() => addNewUser$.asObservable()),
    getUser: vi.fn<(id: string) => Observable<User>>(() => user$.asObservable()),
  }, overrides);
}

export interface ProductsApiServiceMock {
  addProduct$: Subject<{ name: string }>;
  deleteProduct$: Subject<unknown>;
  products$: Subject<Record<string, Product> | null>;
  updateProduct$: Subject<Product>;
  addProduct: ReturnType<typeof vi.fn<(product: Partial<Product>) => Observable<{ name: string }>>>;
  deleteProduct: ReturnType<typeof vi.fn<(product: Product) => Observable<unknown>>>;
  getProducts: ReturnType<typeof vi.fn<() => Observable<Record<string, Product> | null>>>;
  updateProduct: ReturnType<typeof vi.fn<(id: string, product: Product) => Observable<Product>>>;
}

export function createProductsApiServiceMock(overrides: Partial<ProductsApiServiceMock> = {}): ProductsApiServiceMock {
  const addProduct$ = new Subject<{ name: string }>();
  const deleteProduct$ = new Subject<unknown>();
  const products$ = new Subject<Record<string, Product> | null>();
  const updateProduct$ = new Subject<Product>();
  return withOverrides({
    addProduct$, deleteProduct$, products$, updateProduct$,
    addProduct: vi.fn<(product: Partial<Product>) => Observable<{ name: string }>>(() => addProduct$.asObservable()),
    deleteProduct: vi.fn<(product: Product) => Observable<unknown>>(() => deleteProduct$.asObservable()),
    getProducts: vi.fn((): Observable<Record<string, Product> | null> => products$.asObservable()),
    updateProduct: vi.fn<(id: string, product: Product) => Observable<Product>>(() => updateProduct$.asObservable()),
  }, overrides);
}

export function createRecipiesApiServiceMock(overrides: Record<string, unknown> = {}) {
  const addRecipy$ = new Subject<{ name: string }>();
  const updateRecipy$ = new Subject<Recipy>();
  const recipies$ = new Subject<Record<string, Recipy> | null>();
  const recipy$ = new Subject<Recipy>();
  const ingredients$ = new Subject<Record<string, string>>();
  return withOverrides({
    addRecipy$, updateRecipy$, recipies$, recipy$, ingredients$,
    addRecipy: vi.fn<(recipy: NewRecipy) => Observable<{ name: string }>>(() => addRecipy$.asObservable()),
    updateRecipy: vi.fn<(id: string, recipy: Recipy) => Observable<Recipy>>(() => updateRecipy$.asObservable()),
    getRecipies: vi.fn((): Observable<Record<string, Recipy> | null> => recipies$.asObservable()),
    getRecipyById: vi.fn<(id: string) => Observable<Recipy>>(() => recipy$.asObservable()),
    deleteRecipy: vi.fn<(id: string) => Observable<unknown>>(() => of(undefined)),
    saveToIngredientsToAddArray: vi.fn<(ingredient: string) => Observable<{ name: string }>>(() => of({ name: 'ingredient-1' })),
    getIngredientsToAdd: vi.fn((): Observable<Record<string, string>> => ingredients$.asObservable()),
  }, overrides);
}

export interface CommentsApiServiceMock {
  addComment$: Subject<{ name: string }>;
  deleteComment$: Subject<unknown>;
  comments$: Subject<Record<string, Comment> | null>;
  updateComment$: Subject<Comment>;
  addComment: ReturnType<typeof vi.fn<(comment: Comment) => Observable<{ name: string }>>>;
  deleteComment: ReturnType<typeof vi.fn<(id: string) => Observable<unknown>>>;
  getComments: ReturnType<typeof vi.fn<() => Observable<Record<string, Comment> | null>>>;
  updateComment: ReturnType<typeof vi.fn<(id: string, comment: Comment) => Observable<Comment>>>;
}

export function createCommentsApiServiceMock(overrides: Partial<CommentsApiServiceMock> = {}): CommentsApiServiceMock {
  const addComment$ = new Subject<{ name: string }>();
  const deleteComment$ = new Subject<unknown>();
  const comments$ = new Subject<Record<string, Comment> | null>();
  const updateComment$ = new Subject<Comment>();
  return withOverrides({
    addComment$, deleteComment$, comments$, updateComment$,
    addComment: vi.fn<(comment: Comment) => Observable<{ name: string }>>(() => addComment$.asObservable()),
    deleteComment: vi.fn<(id: string) => Observable<unknown>>(() => deleteComment$.asObservable()),
    getComments: vi.fn((): Observable<Record<string, Comment> | null> => comments$.asObservable()),
    updateComment: vi.fn<(id: string, comment: Comment) => Observable<Comment>>(() => updateComment$.asObservable()),
  }, overrides);
}

export function createModalControllerMock<T = unknown>(
  overlay: OverlayMock<T> = createOverlayMock<T>(),
  options: { dismissal?: boolean; role?: string; data?: T } = {},
): ModalControllerMock<T> {
  let dismissal = options.dismissal ?? true;
  if (options.role !== undefined || options.data !== undefined) {
    overlay.setDismissResult(options.role ?? 'confirm', options.data);
  }
  return {
    create: vi.fn(async (_options?: unknown) => overlay),
    dismiss: vi.fn<(data?: T | null, role?: string) => Promise<boolean>>(async (data, role) => {
      overlay.setDismissResult(role ?? 'confirm', data ?? undefined);
      return dismissal;
    }),
    overlay,
    setDismissResult: (role, data) => overlay.setDismissResult(role, data),
  };
}

export function createActionSheetControllerMock<T = unknown>(overlay: OverlayMock<T> = createOverlayMock<T>()) {
  return { create: vi.fn(async (_options?: unknown) => overlay), dismiss: vi.fn(async () => true), overlay };
}

export function createAlertControllerMock<T = unknown>(overlay: OverlayMock<T> = createOverlayMock<T>()) {
  return { create: vi.fn(async (_options?: unknown) => overlay), dismiss: vi.fn(async () => true), overlay };
}

export function createToastControllerMock<T = unknown>(overlay: OverlayMock<T> = createOverlayMock<T>()) {
  return { create: vi.fn(async (_options?: unknown) => overlay), dismiss: vi.fn(async () => true), overlay };
}

export function createPopoverControllerMock<T = unknown>(overlay: OverlayMock<T> = createOverlayMock<T>()) {
  return { create: vi.fn(async (_options?: unknown) => overlay), dismiss: vi.fn(async () => true), overlay };
}

export function createLoadingControllerMock<T = unknown>(overlay: OverlayMock<T> = createOverlayMock<T>()) {
  return { create: vi.fn(async (_options?: unknown) => overlay), dismiss: vi.fn(async () => true), overlay };
}

export function createNavControllerMock() {
  return {
    navigateForward: vi.fn(async (_url: string | UrlTree, _options?: unknown) => true),
    navigateBack: vi.fn(async (_url?: string | UrlTree, _options?: unknown) => true),
    navigateRoot: vi.fn(async (_url: string | UrlTree, _options?: unknown) => true),
    back: vi.fn(),
    setDirection: vi.fn(),
  };
}

export function createPlatformMock() {
  const ready = Promise.resolve();
  return {
    ready: vi.fn(() => ready),
    is: vi.fn((_platform: string) => false),
    platforms: vi.fn(() => ['desktop']),
    width: vi.fn(() => 1024),
    height: vi.fn(() => 768),
    resume: new Subject<void>(),
    pause: new Subject<void>(),
  };
}

export function createShoppingSlidingItemMock(id: string) {
  return {
    id,
    close: vi.fn(async () => undefined),
    getSlidingRatio: vi.fn(() => 0),
  };
}

export function createGestureControllerMock() {
  let config: GestureConfig | undefined;
  const gesture = {
    enable: vi.fn<(enabled?: boolean) => void>(),
    destroy: vi.fn<() => void>(),
    onStart: vi.fn((detail: GestureDetail) => config?.onStart?.(detail)),
    onMove: vi.fn((detail: GestureDetail) => config?.onMove?.(detail)),
    onEnd: vi.fn((detail: GestureDetail) => config?.onEnd?.(detail)),
  };
  return {
    create: vi.fn((nextConfig: GestureConfig) => {
      config = nextConfig;
      return gesture;
    }),
    gesture,
    get config(): GestureConfig | undefined { return config; },
  };
}

export function createSortingOptionsFixture(): RecipySorting[] {
  return [
    RecipySorting.Default,
    RecipySorting.ByLastPrepared,
    RecipySorting.ByTotalPreparationTime,
    RecipySorting.ByActivePreparationTime,
  ];
}

export function createDuplicateDishTagsFixture(
  tag: DishType = DishType['соуси'],
): DishType[] {
  return [tag, tag];
}

export function createDuplicateIngredientIdsFixture(id = 'product-1'): string[] {
  return [id, id];
}

export function createDuplicateCollectionNamesFixture(name = 'Saved'): string[] {
  return [name, name];
}

export function createEmptyCollectionFixture(): RecipyCollection {
  return { name: '', recipies: [] };
}

export function createProductFixture(overrides: Partial<Product> = {}): Product {
  return {
    id: 'product-1',
    name: 'Test product',
    density: 1,
    calories: 100,
    defaultUnit: MeasuringUnit.gr,
    type: ProductType.hardItem,
    sizeChangeCoef: 1,
    ...overrides,
  };
}

export function createSuggestionFixture(value = 'Suggested item'): string { return value; }
export function createDateSelectionFixture(...values: string[]): string[] { return [...values]; }
export function createIngredientFixture(overrides: Partial<Ingredient> = {}): Ingredient {
  return { product: 'product-1', amount: 100, defaultUnit: MeasuringUnit.gr, ...overrides };
}
export function createPreparationStepFixture(
  overrides: Partial<PreparationStep> = {},
): PreparationStep {
  return { description: 'Prepare ingredients', timeActive: 10, timePassive: 0, ...overrides };
}
export function createRecipeFixture(overrides: Partial<Recipy> = {}): Recipy {
  return {
    id: 'recipe-1', name: 'Test recipe', ingrediends: [createIngredientFixture()],
    complexity: Complexity.simple, steps: [createPreparationStepFixture({ description: 'Prepare' })],
    type: [], author: 'Test author', createdOn: 0, isSplitIntoGroups: false, isBaseRecipy: true,
    ...overrides,
  };
}
export function createRecipeDetailFixture(overrides: Partial<Recipy> = {}): Recipy {
  return createRecipeFixture({
    name: 'Recipe detail fixture',
    notApproved: true,
    isCheckedAndApproved: false,
    portionSize: 250,
    isSplitIntoGroups: true,
    ingrediends: [
      createIngredientFixture({ product: 'product-group-b', amount: 200, group: 'Group B' }),
      createIngredientFixture({ product: 'product-group-a', amount: 100, group: 'Group A' }),
      createIngredientFixture({ product: 'product-ungrouped', amount: 50 }),
      createIngredientFixture({ product: 'missing-product', amount: 0, group: 'Group B' }),
      createIngredientFixture({ product: 'invalid-amount', amount: Number.NaN, group: 'Group A' }),
    ],
    ...overrides,
  });
}
export function createHiddenRecipeFixture(overrides: Partial<Recipy> = {}): Recipy {
  return createRecipeFixture({ id: 'hidden-recipe-1', name: 'Hidden recipe', ...overrides });
}
export function createDraftRecipeFixture(overrides: Partial<DraftRecipy> = {}): DraftRecipy {
  return {
    name: 'Draft recipe',
    complexity: Complexity.simple,
    author: 'Test author',
    createdOn: 1_700_000_000_000,
    isSplitIntoGroups: false,
    isBaseRecipy: false,
    ...overrides,
  };
}
export function createNewRecipeFixture(overrides: Partial<NewRecipy> = {}): NewRecipy {
  return {
    name: 'New test recipe', ingrediends: [createIngredientFixture()], complexity: Complexity.simple,
    steps: [createPreparationStepFixture({ description: 'Prepare' })], type: [], author: 'Test author',
    createdOn: 0, isSplitIntoGroups: false, isBaseRecipy: true, ...overrides,
  };
}
export function createCalendarItemFixture(overrides: Partial<RecipyForCalendar_Reworked> = {}): RecipyForCalendar_Reworked {
  return {
    ...createRecipeFixture(), portions: 1, amountPerPortion: 250,
    endTime: new Date('2026-01-01T12:00:00.000Z'), entryId: 'calendar-1', ...overrides,
  };
}
export function createCalendarDatabaseItemFixture(overrides: Partial<CalendarRecipyInDatabase_Reworked> = {}): CalendarRecipyInDatabase_Reworked {
  return {
    recipyId: 'recipe-1', portions: 1, amountPerPortion: 250,
    endTime: new Date('2026-01-01T12:00:00.000Z'), entryId: 'calendar-1', ...overrides,
  };
}
export function createCalendarDateFixture(value: Date | string = new Date(2026, 2, 1, 12)): Date {
  return new Date(value);
}
export function createSettingsDateFixture(value: Date | string = new Date(2026, 0, 15, 12)): Date {
  return new Date(value);
}
export function createCalendarTimeZoneFixture(timeZone = 'UTC') {
  return {
    timeZone,
    day: new Date('2026-03-01T00:00:00.000Z'),
    midnight: new Date('2026-03-02T00:00:00.000Z'),
    meal: new Date('2026-03-01T12:00:00.000Z'),
  };
}
export function createCalendarCommentFixture(
  overrides: Partial<CalendarComment> = {},
): CalendarComment {
  return {
    comment: 'Calendar note',
    date: new Date('2026-01-01T12:00:00.000Z'),
    isReminder: false,
    ...overrides,
  };
}
export function createMealTimeFixture(hour = 9, minute = 5): string {
  return `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
}
export function createAdvancePreparationRecipeFixture(overrides: Partial<Recipy> = {}): Recipy {
  return createRecipeFixture({
    type: [DishType['потребує попередньої підготовки']],
    steps: [{ description: 'Soak overnight', timeActive: 15, timePassive: 720 }],
    ...overrides,
  });
}
export function createOverflowingRecipeFixture(
  overrides: Partial<CalendarRecipyInDatabase_Reworked> = {},
): CalendarRecipyInDatabase_Reworked {
  return createCalendarDatabaseItemFixture({
    recipyId: 'recipe-1',
    endTime: new Date(2026, 2, 2, 0, 30),
    ...overrides,
  });
}
export function makeFilters(overrides: Partial<Filters> = {}): Filters {
  return {
    ingredientsToExclude: [], ingredientsToInclude: [], maxPrepTime: 0, tagsToShow: [], tagsToExclude: [],
    collectionsToInclude: [], search: '', sorting: RecipySorting.Default,
    sortingDirection: RecipySortingDirection.SmallToBig, ...overrides,
  };
}
export function makeCalendarRecipy(overrides: Partial<CalendarRecipyInDatabase_Reworked> = {}): CalendarRecipyInDatabase_Reworked {
  return createCalendarDatabaseItemFixture(overrides);
}
export function createProduct(overrides: Partial<Product> = {}): Product { return createProductFixture(overrides); }
export function createIngredient(overrides: Partial<Ingredient> = {}): Ingredient { return createIngredientFixture(overrides); }
export function createRecipy(overrides: Partial<Recipy> = {}): Recipy { return createRecipeFixture(overrides); }
export function createCommentFixture(overrides: Partial<Comment> = {}): Comment {
  return {
    id: 'comment-1', text: 'Test comment', author: 'Test author',
    addedOn: new Date('2026-01-01T12:00:00.000Z'), recipyId: 'recipe-1', ...overrides,
  };
}

export function createCommentThreadFixture(recipeId = 'recipe-1'): Comment[] {
  const parent = createCommentFixture({
    id: 'parent-comment',
    recipyId: recipeId,
    author: 'owner@example.com',
    text: 'A long comment body: '.padEnd(240, 'x'),
  });
  return [
    parent,
    createCommentFixture({
      id: 'child-comment',
      recipyId: recipeId,
      author: 'reply@example.com',
      parentCommentId: parent.id,
      text: 'Nested reply',
    }),
  ];
}

export function createDateRolloverFixture(): { before: Date; after: Date } {
  return {
    before: new Date(2026, 2, 1, 23, 59, 59),
    after: new Date(2026, 2, 2, 0, 0, 0),
  };
}
export function createShoppingListFixture(overrides: Partial<ShoppingList> = {}): ShoppingList {
  return { name: 'Weekly groceries', isExpanded: true, items: [], ...overrides };
}
export function createFamilyMemberFixture(overrides: Partial<FamilyMember> = {}): FamilyMember {
  return {
    id: 'family-1',
    name: 'Alex',
    noEat: [],
    noLike: [],
    like: [],
    portionSizePercentage: 100,
    ...overrides,
  };
}
export function createPreferencesFixture(overrides: Partial<Preferences> = {}): Preferences {
  return { ...defaultPrefs, ...overrides };
}
export function createRoleFixture(role: Role = Role.User): Role {
  return role;
}
export function createCollectionFixture(overrides: Partial<RecipyCollection> = {}): RecipyCollection {
  return { name: 'Family recipes', recipies: [], ...overrides };
}
export function createUserFixture(overrides: Partial<User> = {}): User {
  return { id: 'user-1', email: 'test@example.com', uid: 'firebase-user-1', role: Role.User, ...overrides };
}
export function createActivatedUserFixture(role: Role = Role.User, overrides: Partial<User> = {}): User {
  return createUserFixture({ role, ...overrides });
}
export type FileFixtureKind = 'empty' | 'image' | 'non-image' | 'oversized';
export function makeFile(
  kind: FileFixtureKind = 'image',
  overrides: { name?: string; type?: string; size?: number } = {},
): File {
  const defaults: Record<FileFixtureKind, { name: string; type: string; size: number }> = {
    empty: { name: 'empty.png', type: 'image/png', size: 0 },
    image: { name: 'recipe.png', type: 'image/png', size: 16 },
    'non-image': { name: 'recipe.txt', type: 'text/plain', size: 16 },
    oversized: { name: 'large-recipe.png', type: 'image/png', size: (10 * 1024 * 1024) + 1 },
  };
  const fixture = { ...defaults[kind], ...overrides };
  return new File([new Uint8Array(fixture.size)], fixture.name, { type: fixture.type });
}
export function createUserMappingFixture(overrides: Partial<UserMappingItem> = {}): UserMappingItem {
  return { cooksterId: 'user-1', firebaseId: 'firebase-user-1', email: 'test@example.com', ...overrides };
}
export const makeProduct = createProductFixture;
export const makeIngredient = createIngredientFixture;
export const makeRecipy = createRecipeFixture;
export const createProductMock = createProductFixture;
export const createIngredientMock = createIngredientFixture;
export const createRecipeMock = createRecipeFixture;
export const createCalendarItemMock = createCalendarItemFixture;
export const createCalendarDatabaseItemMock = createCalendarDatabaseItemFixture;
export const createCommentMock = createCommentFixture;
export const createShoppingListMock = createShoppingListFixture;
export const createUserMock = createUserFixture;
export type RouterMock = ReturnType<typeof createRouterMock>;
export type ActivatedRouteMock = ReturnType<typeof createActivatedRouteMock>;
export type HttpClientMock = ReturnType<typeof createHttpClientMock>;
export type RouterProvider = Pick<Router, 'navigate'>;
export type HttpProvider = Pick<HttpClient, 'get' | 'post' | 'put' | 'patch' | 'delete'>;
export type ActivatedRouteProvider = Pick<ActivatedRoute, 'snapshot' | 'params' | 'queryParams'>;
export type RouterStateSnapshotMock = Partial<RouterStateSnapshot>;

export function createShoppingListTimestampFixture(overrides: Partial<ShoppingListTimestamp> = {}): ShoppingListTimestamp {
  return { name: 'Weekly groceries', lastUsed: 'Thu, 01 Jan 2026 12:00:00 GMT', ...overrides };
}
export async function createRoutedComponent<T>(
  component: Type<T>,
  childComponentStubs: Type<unknown>[] = [],
): Promise<ComponentFixture<T>> {
  await TestBed.configureTestingModule({
    declarations: [component, ...childComponentStubs],
    imports: [RouterModule],
    providers: [provideRouter([])],
    schemas: [CUSTOM_ELEMENTS_SCHEMA],
  }).compileComponents();
  const fixture = TestBed.createComponent(component);
  fixture.detectChanges();
  return fixture;
}

export interface DomControllerMockOptions {
  queuedWrites?: boolean;
  queuedReads?: boolean;
}

export function createDomControllerMock(options: DomControllerMockOptions = {}) {
  const writeQueue: Array<() => void> = [];
  const readQueue: Array<() => void> = [];
  const read = vi.fn((callback: () => void) => {
    if (options.queuedReads) readQueue.push(callback);
    else callback();
  });
  const write = vi.fn((callback: () => void) => {
    if (options.queuedWrites) writeQueue.push(callback);
    else callback();
  });
  return {
    read,
    write,
    flushReads: () => { while (readQueue.length > 0) readQueue.shift()?.(); },
    flushWrites: () => { while (writeQueue.length > 0) writeQueue.shift()?.(); },
    pendingReads: () => readQueue.length,
    pendingWrites: () => writeQueue.length,
  };
}

export function createRouterMock(overrides: Record<string, unknown> = {}) {
  const navigate = vi.fn(async () => true);
  const navigateByUrl = vi.fn(async () => true);
  const events = new Subject<unknown>();
  let currentUrl = typeof overrides.url === 'string' ? overrides.url : '/';
  const mock = withOverrides({
    events,
    url: currentUrl,
    navigate,
    navigateByUrl,
    createUrlTree: vi.fn(() => ({})),
    serializeUrl: vi.fn(() => '/'),
    isActive: vi.fn(() => false),
    setUrl: (url: string) => { currentUrl = url; },
    emitNavigationStart: (url: string, id = 1) => {
      events.next(new NavigationStart(id, url));
    },
    emitNavigationEnd: (url: string, id = 1, urlAfterRedirects = url) => {
      currentUrl = urlAfterRedirects;
      events.next(new NavigationEnd(id, url, urlAfterRedirects));
    },
    resetNavigation: () => {
      navigate.mockClear();
      navigateByUrl.mockClear();
    },
  }, overrides);
  Object.defineProperty(mock, 'url', {
    configurable: true,
    enumerable: true,
    get: () => currentUrl,
    set: (value: string) => { currentUrl = value; },
  });
  return mock;
}

export type TitleMock = Pick<Title, 'setTitle'>;
export function createTitleMock(): TitleMock {
  return { setTitle: vi.fn<(title: string) => void>() };
}

export interface ActivatedRouteSnapshotState {
  params?: Record<string, string>;
  queryParams?: Record<string, string>;
}

export function createActivatedRouteMock(
  overrides: Record<string, unknown> = {},
  initialSnapshot: ActivatedRouteSnapshotState = {},
) {
  const params = new BehaviorSubject(initialSnapshot.params ?? {});
  const queryParams = new BehaviorSubject(initialSnapshot.queryParams ?? {});
  const snapshot = {
    params: params.value,
    queryParams: queryParams.value,
  } as ActivatedRouteSnapshot;
  const mutableSnapshot = snapshot as unknown as ActivatedRouteSnapshotState;
  const setSnapshot = (next: ActivatedRouteSnapshotState) => {
    mutableSnapshot.params = next.params ?? {};
    mutableSnapshot.queryParams = next.queryParams ?? {};
    params.next(mutableSnapshot.params ?? {});
    queryParams.next(mutableSnapshot.queryParams ?? {});
  };
  return withOverrides({
    snapshot,
    params: params.asObservable(),
    queryParams: queryParams.asObservable(),
    paramMap: params.pipe(map(paramsValue => new Map(Object.entries(paramsValue)))),
    queryParamMap: queryParams.pipe(map(paramsValue => new Map(Object.entries(paramsValue)))),
    setSnapshot,
    resetSnapshot: () => setSnapshot({}),
    data: of({}),
    fragment: of(null),
    url: of([]),
    outlet: 'primary',
  }, overrides);
}

export function createHttpClientMock(overrides: Record<string, unknown> = {}) {
  const responses: Record<'get' | 'post' | 'put' | 'patch' | 'delete', Observable<unknown>> = {
    get: of(undefined),
    post: of(undefined),
    put: of(undefined),
    patch: of(undefined),
    delete: of(undefined),
  };
  return withOverrides({
    get: vi.fn(() => responses.get),
    post: vi.fn(() => responses.post),
    put: vi.fn(() => responses.put),
    patch: vi.fn(() => responses.patch),
    delete: vi.fn(() => responses.delete),
    setResponse: (method: keyof typeof responses, response: Observable<unknown>): void => {
      responses[method] = response;
    },
  }, overrides);
}

export function createElementRefMock<T extends object = HTMLElement>(
  nativeElement: T = document.createElement('div') as T,
): ElementRef<T> {
  return new ElementRef(nativeElement);
}

export function createNgZoneMock(): NgZone {
  return {
    run: vi.fn(<T>(callback: () => T): T => callback()),
    runGuarded: vi.fn(<T>(callback: () => T): T => callback()),
    runOutsideAngular: vi.fn(<T>(callback: () => T): T => callback()),
    runTask: vi.fn(<T>(callback: () => T): T => callback()),
    hasPendingMacrotasks: false,
    hasPendingMicrotasks: false,
    isStable: true,
    onUnstable: { subscribe: vi.fn() },
    onMicrotaskEmpty: { subscribe: vi.fn() },
    onStable: { subscribe: vi.fn() },
    onError: { subscribe: vi.fn() },
  } as unknown as NgZone;
}

export function setViewport(width: number, height: number, dispatchResize = true): void {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: height });
  if (dispatchResize) window.dispatchEvent(new Event('resize'));
}

const originalViewport = { width: window.innerWidth, height: window.innerHeight };

export function setViewportSize(width: number, height: number): void {
  setViewport(width, height, false);
}

export interface TimelineDomElementFixture {
  element: HTMLElement;
  scrollIntoView: ReturnType<typeof vi.fn>;
}

export function createTimelineDomFixture() {
  const elements = new Map<string, TimelineDomElementFixture>();
  const addElement = (id: string, top = 0, height = 0): TimelineDomElementFixture => {
    const element = document.createElement('div');
    element.id = id;
    const scrollIntoView = vi.fn();
    element.scrollIntoView = scrollIntoView;
    element.getBoundingClientRect = vi.fn(() => ({
      x: 0,
      y: top,
      top,
      right: 100,
      bottom: top + height,
      left: 0,
      width: 100,
      height,
      toJSON: () => ({}),
    }));
    document.body.appendChild(element);
    const fixture = { element, scrollIntoView };
    elements.set(id, fixture);
    return fixture;
  };

  return {
    addElement,
    getElement: (id: string) => elements.get(id),
    cleanup: () => {
      for (const { element } of elements.values()) element.remove();
      elements.clear();
    },
  };
}

export function dispatchResize(): void {
  window.dispatchEvent(new Event('resize'));
}

afterEach(() => setViewportSize(originalViewport.width, originalViewport.height));

export const decimalCases = [
  { label: 'zero', value: 0 },
  { label: 'negative', value: -3.25 },
  { label: 'fractional', value: 0.5 },
  { label: 'very small', value: 0.001 },
  { label: 'very large', value: 1_000_000_000 },
] as const;

export function freezeClockAt(value: Date | string): () => void {
  const previousTimeZone = process.env['TZ'];
  process.env['TZ'] = 'UTC';
  vi.useFakeTimers();
  vi.setSystemTime(new Date(value));
  return () => {
    vi.useRealTimers();
    if (previousTimeZone === undefined) delete process.env['TZ'];
    else process.env['TZ'] = previousTimeZone;
  };
}

export interface AdminTableActionFixture {
  title: string;
  action: ReturnType<typeof vi.fn<() => void>>;
}
export type AdminTableRowFixture = Array<string | number | boolean | null | undefined | AdminTableActionFixture>;
export interface AdminTableLegendFixture { name: string; active: boolean; }
export interface DensityCalculatorFixture {
  selectedUnit: MeasuringUnit;
  quantityInSelectedUnit: number;
  quantityInGr: number;
  presetDensity: number;
}
export function createAdminTableRowFixture(...cells: AdminTableRowFixture): AdminTableRowFixture { return cells; }
export function createAdminTableLegendFixture(overrides: Partial<AdminTableLegendFixture> = {}): AdminTableLegendFixture {
  return { name: 'Name', active: true, ...overrides };
}
export function createDensityCalculatorFixture(overrides: Partial<DensityCalculatorFixture> = {}): DensityCalculatorFixture {
  return { selectedUnit: MeasuringUnit.tableSpoon, quantityInSelectedUnit: 1, quantityInGr: 1, presetDensity: 0, ...overrides };
}
