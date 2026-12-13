import { ElementRef, NgZone, signal } from '@angular/core';
import {
  ActivatedRoute,
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
} from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Observable, Subject, of } from 'rxjs';
import { vi } from 'vitest';
import { afterEach } from 'vitest';
import { Role, User, UserMappingItem } from 'src/app/models/auth.models';
import { CalendarRecipyInDatabase_Reworked, RecipyForCalendar_Reworked } from 'src/app/models/calendar.models';
import { Comment } from 'src/app/models/comments.models';
import { Filters, RecipySorting, RecipySortingDirection } from 'src/app/models/filters.models';
import {
  Complexity,
  Ingredient,
  MeasuringUnit,
  NewRecipy,
  Product,
  ProductType,
  Recipy,
} from 'src/app/models/recipies.models';
import { ShoppingList } from 'src/app/models/shopping-list.models';

export interface OverlayEventMock<T = unknown> {
  role: string;
  data: T | undefined;
}

export interface OverlayMock<T = unknown> {
  present: ReturnType<typeof vi.fn>;
  dismiss: ReturnType<typeof vi.fn>;
  onWillDismiss: ReturnType<typeof vi.fn>;
  onDidDismiss: ReturnType<typeof vi.fn>;
  setDismissResult: (role: string, data?: T) => void;
}

export function createOverlayMock<T = unknown>(
  options: { role?: string; data?: T } = {},
): OverlayMock<T> {
  let result: OverlayEventMock<T> = {
    role: options.role ?? 'confirm',
    data: options.data,
  };

  return {
    present: vi.fn(async () => undefined),
    dismiss: vi.fn(async (role?: string, data?: T) => {
      result = { role: role ?? result.role, data: data ?? result.data };
      return true;
    }),
    onWillDismiss: vi.fn(async () => ({ ...result })),
    onDidDismiss: vi.fn(async () => ({ ...result })),
    setDismissResult: (role, data) => {
      result = { role, data };
    },
  };
}

const withOverrides = <T extends object>(defaults: T, overrides: Partial<T>): T => ({
  ...defaults,
  ...overrides,
});

export function createUiServiceMock(overrides: Record<string, unknown> = {}) {
  return withOverrides({
    getIsLoading: signal(false).asReadonly(),
    getIsSuccessMessage: signal<string | null>(null).asReadonly(),
    getIsError: signal<string | null>(null).asReadonly(),
    getIsSidebarOpen: signal(false).asReadonly(),
    getCurrentRoute: signal('').asReadonly(),
    getPreviousRoute: signal('').asReadonly(),
    setCurrentRoute: vi.fn(),
    setIsLoadingTrue: vi.fn(),
    setIsLoadingFalse: vi.fn(),
    showSuccessMessage: vi.fn(),
    dismissSuccessMessage: vi.fn(),
    setError: vi.fn(),
    resetError: vi.fn(),
    setIsSidebarOpen: vi.fn(),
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

export function createProductsServiceMock(overrides: Record<string, unknown> = {}) {
  return withOverrides({
    getProducts: signal<Product[]>([]).asReadonly(),
    getSortedProducts: signal<Product[]>([]).asReadonly(),
    getIsProductsLoaded: signal(false).asReadonly(),
    getIngredientsToAdd: signal<string[]>([]).asReadonly(),
    loadProducts: vi.fn((): Observable<Product[]> => of([])),
    addNewProduct: vi.fn(),
    updateProduct: vi.fn((): Observable<Product | null> => of(null)),
  }, overrides);
}

export function createRecipiesServiceMock(overrides: Record<string, unknown> = {}) {
  return withOverrides({
    getRecipies: signal<Recipy[]>([]).asReadonly(),
    recipiesInRandomOrder: signal<Recipy[]>([]).asReadonly(),
    recipiesWithFilterEnabled: signal<Recipy[]>([]).asReadonly(),
    recipiesWithFilterEnabledCount: signal(0).asReadonly(),
    hiddenRecipies: signal<Recipy[]>([]).asReadonly(),
    getIsRecipiesLoaded: signal(false).asReadonly(),
    missingIngredients: signal<string[]>([]).asReadonly(),
    loadRecipies: vi.fn((): Observable<Recipy[]> => of([])),
    updateRecipy: vi.fn((): Observable<Recipy | null> => of(null)),
    addNewRecipy: vi.fn((): Observable<Recipy | null> => of(null)),
    loadNewIngredients: vi.fn(),
  }, overrides);
}

export function createUserDataServiceMock(overrides: Record<string, unknown> = {}) {
  return withOverrides({
    isUserLoggedIn: signal(false).asReadonly(),
    isAdmin: signal(false).asReadonly(),
    userId: signal<string | null>(null).asReadonly(),
    userEmail: signal<string | null>(null).asReadonly(),
    userShoppingLists: signal<ShoppingList[]>([]).asReadonly(),
    userImg: signal<string | null>(null).asReadonly(),
    userRole: signal<Role | null>(null).asReadonly(),
    userRecipeCollections: signal([]).asReadonly(),
    userDraftRecipies: signal([]).asReadonly(),
    userPreferences: signal(null).asReadonly(),
    userFamily: signal([]).asReadonly(),
    userPlannedRecipies: signal<CalendarRecipyInDatabase_Reworked[]>([]).asReadonly(),
    userPlannedComments: signal([]).asReadonly(),
    setCurrentUser: vi.fn(),
    resetCurrentUser: vi.fn(),
    updatePreferences: vi.fn(),
    updateNoShowRecipies: vi.fn(),
    updateFamily: vi.fn(),
    createCollection: vi.fn(),
    updateCollections: vi.fn(),
    updateShoppingLists: vi.fn(),
    addDraftRecipy: vi.fn(),
    updateDraftRecipy: vi.fn(),
    deleteDraftRecipy: vi.fn(),
    addRecipyToCalendar: vi.fn(),
    addCommentToCalendar: vi.fn(),
    updateCommentInCalendar: vi.fn(),
    removeCommentFromCalendar: vi.fn(),
    updateRecipyInCalendar: vi.fn(),
    removeRecipyFromCalendar: vi.fn(),
    removePlannedRecipiesOlderThan: vi.fn(),
  }, overrides);
}

export function createUserServiceMock(overrides: Record<string, unknown> = {}) {
  return withOverrides({
    allUsers: undefined as User[] | undefined,
    userAtFirebaseAuth: undefined as User | undefined,
    $currentUserId: signal<string | null>(null).asReadonly(),
    allUsersMapping: [],
    getUserData: vi.fn(),
    getCurrentUserData: vi.fn(),
    addUser: vi.fn(),
  }, overrides);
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

export function createFiltersServiceMock(overrides: Record<string, unknown> = {}) {
  return withOverrides({
    getCurrentFilters: signal({
      ingredientsToExclude: [],
      ingredientsToInclude: [],
      maxPrepTime: 0,
      tagsToShow: [],
      tagsToExclude: [],
      collectionsToInclude: [],
      search: '',
    }).asReadonly(),
    isShowWidget: signal(false).asReadonly(),
    clearSearch$: new Subject<void>(),
    clearSearch: vi.fn(),
    toggleIngredsToshow: vi.fn(),
    toggleIngredsToNotshow: vi.fn(),
    toggleTagToShow: vi.fn(),
    toggleTagToExclude: vi.fn(),
    toggleCollectionToShow: vi.fn(),
    toggleSearch: vi.fn(),
    toggleSorting: vi.fn(),
    toggleSortingDirection: vi.fn(),
    resetSortingToDefault: vi.fn(),
    resetFilters: vi.fn(),
  }, overrides);
}

export function createDataMappingServiceMock(overrides: Record<string, unknown> = {}) {
  return withOverrides({
    getIngredientText: vi.fn(() => 'Ingredient'),
    getProductNameById: vi.fn(() => 'Product'),
    getProductIdByName: vi.fn(() => 'product-1'),
    getProductById: vi.fn(() => createProductFixture()),
    getDefaultMU: vi.fn(() => MeasuringUnit.gr),
    getIsIngredientInDB: vi.fn(() => createProductFixture()),
    getIsIngredientIncludedInAmountCalculation: vi.fn(() => true),
    getCoeficient: vi.fn(() => 1),
    getAmountChangeCoef: vi.fn(() => 1),
    transformToGr: vi.fn((_id: string, amount: number) => amount),
    countRecipyCalorificValue: vi.fn(() => 0),
    countRecipyTotalCalories: vi.fn(() => 0),
    getIngredientType: vi.fn(() => ProductType.hardItem),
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
  return withOverrides({
    shoppingListTimestamps: signal([]).asReadonly(),
    updateShoppingList: vi.fn(),
    loadTimestamps: vi.fn(),
    updateTimeStamp: vi.fn(),
    sortListByTimestamps: vi.fn((lists: ShoppingList[]) => lists),
  }, overrides);
}

export function createDialogsServiceMock(overrides: Record<string, unknown> = {}) {
  return withOverrides({
    presentActionSheet: vi.fn(async () => ({ role: 'confirm', data: undefined })),
    openConfirmationDialog: vi.fn(async () => ({ role: 'confirm', data: undefined })),
    presentInfoToast: vi.fn(async () => undefined),
    presentInfoToastWithDismiss: vi.fn(async () => undefined),
    openModal: vi.fn(async () => undefined),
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
  return withOverrides({
    getOpenedRecipies: signal<RecipyForCalendar_Reworked[]>([]).asReadonly(),
    openRecipy: vi.fn(),
    closeRecipy: vi.fn(),
    updateOpenedRecipies: vi.fn(),
  }, overrides);
}

export function createSaveAsPdfServiceMock(overrides: Record<string, unknown> = {}) {
  return withOverrides({ captureScreen: vi.fn() }, overrides);
}

export function createAuthApiServiceMock(
  overrides: Record<string, unknown> = {},
) {
  const addUser$ = new Subject<{ name: string }>();
  const updateUser$ = new Subject<User>();
  const allUsers$ = new Subject<unknown[]>();
  const addNewUser$ = new Subject<unknown[]>();
  const user$ = new Subject<User>();
  return withOverrides({
    addUser$: addUser$,
    updateUser$: updateUser$,
    allUsers$: allUsers$,
    addNewUser$: addNewUser$,
    user$: user$,
    addUser: vi.fn(() => addUser$.asObservable()),
    updateUser: vi.fn(() => updateUser$.asObservable()),
    getAllUsers: vi.fn(() => allUsers$.asObservable()),
    addNewUser: vi.fn(() => addNewUser$.asObservable()),
    getUser: vi.fn(() => user$.asObservable()),
  }, overrides);
}

export function createProductsApiServiceMock(overrides: Record<string, unknown> = {}) {
  const addProduct$ = new Subject<{ name: string }>();
  const products$ = new Subject<Record<string, Product>>();
  const updateProduct$ = new Subject<Product>();
  return withOverrides({
    addProduct$, products$, updateProduct$,
    addProduct: vi.fn(() => addProduct$.asObservable()),
    deleteProduct: vi.fn(() => of(undefined)),
    getProducts: vi.fn(() => products$.asObservable()),
    updateProduct: vi.fn(() => updateProduct$.asObservable()),
  }, overrides);
}

export function createRecipiesApiServiceMock(overrides: Record<string, unknown> = {}) {
  const addRecipy$ = new Subject<{ name: string }>();
  const updateRecipy$ = new Subject<Recipy>();
  const recipies$ = new Subject<Recipy[]>();
  const recipy$ = new Subject<Recipy>();
  const ingredients$ = new Subject<Record<string, string>>();
  return withOverrides({
    addRecipy$, updateRecipy$, recipies$, recipy$, ingredients$,
    addRecipy: vi.fn(() => addRecipy$.asObservable()),
    updateRecipy: vi.fn(() => updateRecipy$.asObservable()),
    getRecipies: vi.fn(() => recipies$.asObservable()),
    getRecipyById: vi.fn(() => recipy$.asObservable()),
    deleteRecipy: vi.fn(() => of(undefined)),
    saveToIngredientsToAddArray: vi.fn(() => of({ name: 'ingredient-1' })),
    getIngredientsToAdd: vi.fn(() => ingredients$.asObservable()),
  }, overrides);
}

export function createCommentsApiServiceMock(overrides: Record<string, unknown> = {}) {
  const addComment$ = new Subject<{ name: string }>();
  const comments$ = new Subject<Record<string, Comment> | null>();
  const updateComment$ = new Subject<Comment>();
  return withOverrides({
    addComment$, comments$, updateComment$,
    addComment: vi.fn(() => addComment$.asObservable()),
    deleteComment: vi.fn(() => of(undefined)),
    getComments: vi.fn(() => comments$.asObservable()),
    updateComment: vi.fn(() => updateComment$.asObservable()),
  }, overrides);
}

export function createModalControllerMock(
  overlay: OverlayMock = createOverlayMock(),
) {
  return { create: vi.fn(async () => overlay), dismiss: vi.fn(async () => true), overlay };
}

export function createActionSheetControllerMock(
  overlay: OverlayMock = createOverlayMock(),
) {
  return { create: vi.fn(async () => overlay), dismiss: vi.fn(async () => true), overlay };
}

export function createToastControllerMock(
  overlay: OverlayMock = createOverlayMock(),
) {
  return { create: vi.fn(async () => overlay), dismiss: vi.fn(async () => true), overlay };
}

export function createGestureControllerMock() {
  const gesture = {
    enable: vi.fn(),
    destroy: vi.fn(),
  };
  return { create: vi.fn(() => gesture), gesture };
}

export function createDomControllerMock() {
  return {
    read: vi.fn((callback: () => void) => callback()),
    write: vi.fn((callback: () => void) => callback()),
  };
}

export function createRouterMock(overrides: Record<string, unknown> = {}) {
  return withOverrides({
    events: new Subject<unknown>(),
    url: '/',
    navigate: vi.fn(async () => true),
    navigateByUrl: vi.fn(async () => true),
    createUrlTree: vi.fn(() => ({})),
    serializeUrl: vi.fn(() => '/'),
    isActive: vi.fn(() => false),
  }, overrides);
}

export function createActivatedRouteMock(overrides: Record<string, unknown> = {}) {
  const snapshot = {} as ActivatedRouteSnapshot;
  return withOverrides({
    snapshot,
    params: of({}),
    queryParams: of({}),
    paramMap: of({ get: () => null }),
    queryParamMap: of({ get: () => null }),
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
    setResponse: (
      method: keyof typeof responses,
      response: Observable<unknown>,
    ): void => {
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

const originalViewport = {
  width: window.innerWidth,
  height: window.innerHeight,
};

export function setViewportSize(width: number, height: number): void {
  setViewport(width, height, false);
}

export function dispatchResize(): void {
  window.dispatchEvent(new Event('resize'));
}

afterEach(() => {
  setViewportSize(originalViewport.width, originalViewport.height);
});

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
    if (previousTimeZone === undefined) {
      delete process.env['TZ'];
    } else {
      process.env['TZ'] = previousTimeZone;
    }
  };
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

export function createIngredientFixture(overrides: Partial<Ingredient> = {}): Ingredient {
  return {
    product: 'product-1',
    amount: 100,
    defaultUnit: MeasuringUnit.gr,
    ...overrides,
  };
}

export function createRecipeFixture(overrides: Partial<Recipy> = {}): Recipy {
  return {
    id: 'recipe-1',
    name: 'Test recipe',
    ingrediends: [createIngredientFixture()],
    complexity: Complexity.simple,
    steps: [{ description: 'Prepare', timeActive: 10, timePassive: 0 }],
    type: [],
    author: 'Test author',
    createdOn: 0,
    isSplitIntoGroups: false,
    isBaseRecipy: true,
    ...overrides,
  };
}

export function createNewRecipeFixture(overrides: Partial<NewRecipy> = {}): NewRecipy {
  return {
    name: 'New test recipe',
    ingrediends: [createIngredientFixture()],
    complexity: Complexity.simple,
    steps: [{ description: 'Prepare', timeActive: 10, timePassive: 0 }],
    type: [],
    author: 'Test author',
    createdOn: 0,
    isSplitIntoGroups: false,
    isBaseRecipy: true,
    ...overrides,
  };
}

export function createCalendarItemFixture(
  overrides: Partial<RecipyForCalendar_Reworked> = {},
): RecipyForCalendar_Reworked {
  return {
    ...createRecipeFixture(),
    portions: 1,
    amountPerPortion: 250,
    endTime: new Date('2026-01-01T12:00:00.000Z'),
    entryId: 'calendar-1',
    ...overrides,
  };
}

export function createCalendarDatabaseItemFixture(
  overrides: Partial<CalendarRecipyInDatabase_Reworked> = {},
): CalendarRecipyInDatabase_Reworked {
  return {
    recipyId: 'recipe-1',
    portions: 1,
    amountPerPortion: 250,
    endTime: new Date('2026-01-01T12:00:00.000Z'),
    entryId: 'calendar-1',
    ...overrides,
  };
}

export function makeFilters(overrides: Partial<Filters> = {}): Filters {
  return {
    ingredientsToExclude: [],
    ingredientsToInclude: [],
    maxPrepTime: 0,
    tagsToShow: [],
    tagsToExclude: [],
    collectionsToInclude: [],
    search: '',
    sorting: RecipySorting.Default,
    sortingDirection: RecipySortingDirection.SmallToBig,
    ...overrides,
  };
}

export function makeCalendarRecipy(
  overrides: Partial<CalendarRecipyInDatabase_Reworked> = {},
): CalendarRecipyInDatabase_Reworked {
  return createCalendarDatabaseItemFixture(overrides);
}

export function createProduct(overrides: Partial<Product> = {}): Product {
  return createProductFixture(overrides);
}

export function createIngredient(overrides: Partial<Ingredient> = {}): Ingredient {
  return createIngredientFixture(overrides);
}

export function createRecipy(overrides: Partial<Recipy> = {}): Recipy {
  return createRecipeFixture(overrides);
}

export function createCommentFixture(overrides: Partial<Comment> = {}): Comment {
  return {
    id: 'comment-1',
    text: 'Test comment',
    author: 'Test author',
    addedOn: new Date('2026-01-01T12:00:00.000Z'),
    recipyId: 'recipe-1',
    ...overrides,
  };
}

export function createShoppingListFixture(overrides: Partial<ShoppingList> = {}): ShoppingList {
  return {
    name: 'Weekly groceries',
    isExpanded: true,
    items: [],
    ...overrides,
  };
}

export function createUserFixture(overrides: Partial<User> = {}): User {
  return {
    id: 'user-1',
    email: 'test@example.com',
    uid: 'firebase-user-1',
    role: Role.User,
    ...overrides,
  };
}

export function createUserMappingFixture(
  overrides: Partial<UserMappingItem> = {},
): UserMappingItem {
  return {
    cooksterId: 'user-1',
    firebaseId: 'firebase-user-1',
    email: 'test@example.com',
    ...overrides,
  };
}

// Short aliases retained for existing test consumers.
export const makeProduct = createProductFixture;
export const makeIngredient = createIngredientFixture;
export const makeRecipy = createRecipeFixture;

// These aliases keep the fixtures discoverable under both "fixture" and "mock" naming.
export const createProductMock = createProductFixture;
export const createIngredientMock = createIngredientFixture;
export const createRecipeMock = createRecipeFixture;
export const createCalendarItemMock = createCalendarItemFixture;
export const createCalendarDatabaseItemMock = createCalendarDatabaseItemFixture;
export const createCommentMock = createCommentFixture;
export const createShoppingListMock = createShoppingListFixture;
export const createUserMock = createUserFixture;

// Type-only references make consumers' provider declarations explicit without importing concrete classes.
export type RouterMock = ReturnType<typeof createRouterMock>;
export type ActivatedRouteMock = ReturnType<typeof createActivatedRouteMock>;
export type HttpClientMock = ReturnType<typeof createHttpClientMock>;
export type RouterProvider = Pick<Router, 'navigate'>;
export type HttpProvider = Pick<HttpClient, 'get' | 'post' | 'put' | 'patch' | 'delete'>;
export type ActivatedRouteProvider = Pick<ActivatedRoute, 'snapshot' | 'params' | 'queryParams'>;
export type RouterStateSnapshotMock = Partial<RouterStateSnapshot>;
