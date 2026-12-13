import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { defaultPrefs, Role, User } from 'src/app/models/auth.models';
import { CalendarComment, CalendarRecipyInDatabase_Reworked } from 'src/app/models/calendar.models';
import { DraftRecipy, RecipyCollection } from 'src/app/models/recipies.models';
import { ShoppingList } from 'src/app/models/shopping-list.models';
import {
  createAuthApiServiceMock,
  createCalendarDatabaseItemFixture,
  createCalendarItemFixture,
  createNewRecipeFixture,
  createShoppingListFixture,
  createUiServiceMock,
  createUserFixture,
} from 'src/testing/mocks';
import { AuthApiService } from './auth-api.service';
import { UiService } from './ui.service';
import { UserDataService } from './user-data.service';

describe('UserDataService domain mutations', () => {
  let service: UserDataService;
  let api: ReturnType<typeof createAuthApiServiceMock>;
  let ui: ReturnType<typeof createUiServiceMock>;

  const createDraftRecipeFixture = (overrides: Partial<DraftRecipy> = {}): DraftRecipy =>
    createNewRecipeFixture(overrides);

  const family = [{
    id: 'family-1',
    name: 'Alex',
    noEat: [],
    noLike: [],
    like: [],
    portionSizePercentage: 100,
  }];

  const seedUser = (overrides: Partial<User> = {}): User => createUserFixture({
    id: 'user-1',
    email: 'user@example.com',
    role: Role.User,
    shoppingLists: [createShoppingListFixture({ name: 'Existing list' })],
    preferences: { ...defaultPrefs, noShowRecipies: ['old-hidden'] },
    family,
    collections: [{ name: 'Dinner', recipies: ['recipe-1'] }],
    draftRecipies: [createDraftRecipeFixture({ name: 'Original draft' })],
    plannedRecipies: [createCalendarDatabaseItemFixture()],
    plannedComments: [{
      comment: 'Original comment',
      date: new Date('2026-01-01T12:00:00.000Z'),
      isReminder: false,
    }],
    ...overrides,
  });

  beforeEach(() => {
    api = createAuthApiServiceMock();
    ui = createUiServiceMock();
    TestBed.configureTestingModule({
      providers: [
        UserDataService,
        { provide: AuthApiService, useValue: api },
        { provide: UiService, useValue: ui },
      ],
    });
    service = TestBed.inject(UserDataService);
  });

  function emitSuccessfulUpdate(): User {
    const persisted = createUserFixture({ id: 'persisted' });
    api.updateUser$.next(persisted);
    return persisted;
  }

  function expectPending(payload: Partial<User>): void {
    expect(api.updateUser).toHaveBeenCalledWith('user-1', payload);
    expect(ui.isLoading()).toBe(true);
  }

  it('exposes current-user derived state and defaults for an unauthenticated state', () => {
    expect(service.isUserLoggedIn()).toBe(false);
    expect(service.isAdmin()).toBe(false);
    expect(service.userId()).toBeNull();
    expect(service.userEmail()).toBeNull();
    expect(service.userImg()).toBeNull();
    expect(service.userRole()).toBeNull();
    expect(service.userPreferences()).toBeNull();
    expect(service.userShoppingLists()).toEqual([]);
    expect(service.userFamily()).toEqual([]);
    expect(service.userRecipeCollections()).toEqual([]);
    expect(service.userDraftRecipies()).toEqual([]);
    expect(service.userPlannedRecipies()).toEqual([]);
    expect(service.userPlannedComments()).toEqual([]);

    const user = seedUser({ role: Role.Admin, img: 'photo.png' });
    service.setCurrentUser(user);
    expect(service.isUserLoggedIn()).toBe(true);
    expect(service.isAdmin()).toBe(true);
    expect(service.userId()).toBe('user-1');
    expect(service.userEmail()).toBe('user@example.com');
    expect(service.userImg()).toBe('photo.png');
    expect(service.userRole()).toBe(Role.Admin);
    expect(service.userPreferences()).toBe(user.preferences);
    expect(service.userFamily()).toBe(user.family);
    expect(service.userRecipeCollections()).toBe(user.collections);
    expect(service.userDraftRecipies()).toBe(user.draftRecipies);
    expect(service.userPlannedRecipies()).toBe(user.plannedRecipies);
    expect(service.userPlannedComments()).toBe(user.plannedComments);

    service.resetCurrentUser();
    expect(service.isUserLoggedIn()).toBe(false);
  });

  it('does not start persistence without both a current user and ID', () => {
    service.updatePreferences(defaultPrefs);
    service.updateFamily(family);
    expect(api.updateUser).not.toHaveBeenCalled();
    expect(ui.setIsLoadingTrue).not.toHaveBeenCalled();

    service.setCurrentUser(createUserFixture({ id: undefined }));
    service.updateCollections([]);
    expect(api.updateUser).not.toHaveBeenCalled();
  });

  it('persists preferences completely, then applies the payload and clears loading on success', () => {
    const user = seedUser();
    service.setCurrentUser(user);
    const preferences = { ...defaultPrefs, defaultPortionSize: 333, noShowProducts: ['product-1'] };

    service.updatePreferences(preferences);

    expectPending({ preferences });
    expect(api.updateUser.mock.calls[0]?.[1].preferences).not.toBe(preferences);
    expect(service.userPreferences()).toBe(user.preferences);
    emitSuccessfulUpdate();
    expect(service.userPreferences()).toEqual(preferences);
    expect(ui.isLoading()).toBe(false);
    expect(ui.showSuccessMessage).toHaveBeenCalledWith('Налаштування збережено');
  });

  it('preserves current state, cleans loading, and reports a rejected persistence call', () => {
    const user = seedUser();
    service.setCurrentUser(user);
    const preferences = { ...defaultPrefs, defaultPortionSize: 999 };

    service.updatePreferences(preferences);
    api.updateUser$.error(new Error('offline'));

    expect(service.userPreferences()).toBe(user.preferences);
    expect(ui.isLoading()).toBe(false);
    expect(ui.setError).toHaveBeenCalledWith('Не вдалось зберегти: offline');
    expect(ui.showSuccessMessage).not.toHaveBeenCalled();
  });

  it('updates no-show recipes using existing preferences or default preferences', () => {
    service.setCurrentUser(seedUser());
    service.updateNoShowRecipies(['hidden-1']);
    expect(api.updateUser).toHaveBeenLastCalledWith('user-1', {
      preferences: { ...defaultPrefs, noShowRecipies: ['hidden-1'] },
    });
    emitSuccessfulUpdate();

    const withoutPreferences = seedUser({ preferences: undefined });
    service.setCurrentUser(withoutPreferences);
    service.updateNoShowRecipies(['hidden-2']);
    expect(api.updateUser).toHaveBeenLastCalledWith('user-1', {
      preferences: { ...defaultPrefs, noShowRecipies: ['hidden-2'] },
    });
  });

  it('persists the complete family array and applies it only after success', () => {
    const user = seedUser();
    service.setCurrentUser(user);
    const nextFamily = [...family, { ...family[0], id: 'family-2', name: 'Sam' }];

    service.updateFamily(nextFamily);
    expectPending({ family: nextFamily });
    expect(service.userFamily()).toBe(user.family);
    emitSuccessfulUpdate();
    expect(service.userFamily()).toEqual(nextFamily);
    expect(ui.showSuccessMessage).toHaveBeenCalledWith('Налаштування сім\'ї збережено');
  });

  it('creates collections with an appended empty recipe list and a success message', () => {
    const existing = { name: 'Dinner', recipies: ['recipe-1'] };
    service.setCurrentUser(seedUser({ collections: [existing] }));

    service.createCollection('Lunch');

    const payload = [{ ...existing }, { name: 'Lunch', recipies: [] }];
    expectPending({ collections: payload });
    expect(api.updateUser.mock.calls[0]?.[1].collections).not.toBe(service.userRecipeCollections());
    emitSuccessfulUpdate();
    expect(service.userRecipeCollections()).toEqual(payload);
    expect(ui.showSuccessMessage).toHaveBeenCalledWith('Колекція Lunch створена');
  });

  it('replaces all collections, shopping lists, and their exact payloads', () => {
    service.setCurrentUser(seedUser());
    const collections: RecipyCollection[] = [{ name: 'Favorites', recipies: ['recipe-2'] }];
    service.updateCollections(collections);
    expect(api.updateUser).toHaveBeenLastCalledWith('user-1', { collections });
    emitSuccessfulUpdate();

    const lists: ShoppingList[] = [createShoppingListFixture({ name: 'New list' })];
    service.updateShoppingLists(lists);
    expect(api.updateUser).toHaveBeenLastCalledWith('user-1', { shoppingLists: lists });
    emitSuccessfulUpdate();
    expect(service.userShoppingLists()).toEqual(lists);
  });

  it('appends draft recipes without mutating the cached draft array before persistence', () => {
    const original = createDraftRecipeFixture({ name: 'Original' });
    service.setCurrentUser(seedUser({ draftRecipies: [original] }));
    const added = createDraftRecipeFixture({ name: 'Added' });

    service.addDraftRecipy(added);

    const payload = [original, added];
    expectPending({ draftRecipies: payload });
    expect(api.updateUser.mock.calls[0]?.[1].draftRecipies).not.toBe(service.userDraftRecipies());
    expect(service.userDraftRecipies()).toEqual([original]);
    emitSuccessfulUpdate();
    expect(service.userDraftRecipies()).toEqual(payload);
    expect(ui.showSuccessMessage).toHaveBeenCalledWith('Added додано в чернетки');
  });

  it('replaces a draft in a cloned payload and preserves cached state on failure', () => {
    const original = createDraftRecipeFixture({ name: 'Original' });
    const drafts = [original];
    service.setCurrentUser(seedUser({ draftRecipies: drafts }));
    const replacement = createDraftRecipeFixture({ name: 'Replacement' });

    service.updateDraftRecipy(replacement, 0);

    expect(api.updateUser).toHaveBeenCalledWith('user-1', { draftRecipies: [replacement] });
    expect(api.updateUser.mock.calls[0]?.[1].draftRecipies).not.toBe(drafts);
    expect(drafts).toEqual([original]);
    api.updateUser$.error(new Error('draft offline'));
    expect(service.userDraftRecipies()).toBe(drafts);
    expect(ui.setError).toHaveBeenCalledWith('Не вдалось зберегти: draft offline');
  });

  it('deletes a draft by index into a cloned array and persists the complete remainder', () => {
    const first = createDraftRecipeFixture({ name: 'First' });
    const second = createDraftRecipeFixture({ name: 'Second' });
    const drafts = [first, second];
    service.setCurrentUser(seedUser({ draftRecipies: drafts }));

    service.deleteDraftRecipy(0);

    expectPending({ draftRecipies: [second] });
    expect(service.userDraftRecipies()).toBe(drafts);
    emitSuccessfulUpdate();
    expect(service.userDraftRecipies()).toEqual([second]);
    expect(ui.showSuccessMessage).toHaveBeenCalledWith('Чернетку видалено');
  });

  it('maps calendar recipe display data to the complete persistence shape and appends it', () => {
    const existing = createCalendarDatabaseItemFixture({ entryId: 'existing' });
    service.setCurrentUser(seedUser({ plannedRecipies: [existing] }));
    const display = createCalendarItemFixture({
      id: 'recipe-2',
      name: 'Calendar display',
      portions: 4,
      amountPerPortion: 275,
      endTime: new Date('2026-02-02T18:00:00.000Z'),
      entryId: 'entry-2',
      prepStart: new Date('2026-02-02T17:00:00.000Z'),
    });

    service.addRecipyToCalendar(display);

    const saved: CalendarRecipyInDatabase_Reworked = {
      recipyId: 'recipe-2',
      portions: 4,
      amountPerPortion: 275,
      endTime: display.endTime,
      entryId: 'entry-2',
    };
    expectPending({ plannedRecipies: [existing, saved] });
    emitSuccessfulUpdate();
    expect(service.userPlannedRecipies()).toEqual([existing, saved]);
    expect(ui.showSuccessMessage).toHaveBeenCalledWith('Calendar display додано');
  });

  it('appends calendar comments with exact dates and reminder type', () => {
    const existingDate = new Date('2026-01-01T12:00:00.000Z');
    const selectedDate = new Date('2026-04-04T10:30:00.000Z');
    const existing: CalendarComment = { comment: 'Existing', date: existingDate, isReminder: false };
    service.setCurrentUser(seedUser({ plannedComments: [existing] }));

    service.addCommentToCalendar('Remember', selectedDate, true);

    const expected = { comment: 'Remember', date: selectedDate, isReminder: true };
    expectPending({ plannedComments: [existing, expected] });
    emitSuccessfulUpdate();
    expect(service.userPlannedComments()).toEqual([existing, expected]);
    expect(ui.showSuccessMessage).toHaveBeenCalledWith('Нагадування додано');
  });

  it('updates calendar comments only when both comment text and Date reference match', () => {
    const date = new Date('2026-01-01T12:00:00.000Z');
    const previous: CalendarComment = { comment: 'Before', date, isReminder: false };
    const unrelated: CalendarComment = {
      comment: 'Before',
      date: new Date(date),
      isReminder: false,
    };
    service.setCurrentUser(seedUser({ plannedComments: [previous, unrelated] }));
    const next: CalendarComment = { comment: 'After', date, isReminder: true };

    service.updateCommentInCalendar(previous, next);

    expectPending({ plannedComments: [next, unrelated] });
    emitSuccessfulUpdate();
    expect(ui.showSuccessMessage).toHaveBeenCalledWith('Коментар оновлено');
  });

  it('removes comments sharing either the text or Date reference because of the current AND predicate', () => {
    const date = new Date('2026-01-01T12:00:00.000Z');
    const target: CalendarComment = { comment: 'Target', date, isReminder: true };
    const sameText = { comment: 'Target', date: new Date('2026-02-01T12:00:00Z'), isReminder: false };
    const sameDate = { comment: 'Other', date, isReminder: false };
    const kept = { comment: 'Kept', date: new Date('2026-03-01T12:00:00Z'), isReminder: false };
    service.setCurrentUser(seedUser({ plannedComments: [target, sameText, sameDate, kept] }));

    service.removeCommentFromCalendar(target);

    expectPending({ plannedComments: [kept] });
    emitSuccessfulUpdate();
    expect(ui.showSuccessMessage).toHaveBeenCalledWith('Нагадування видалено');
  });

  it('updates matching calendar recipes to a complete database record', () => {
    const date = new Date('2026-05-01T12:00:00.000Z');
    const existing = createCalendarDatabaseItemFixture({
      recipyId: 'recipe-1', portions: 2, amountPerPortion: 250, endTime: date,
    });
    const untouched = createCalendarDatabaseItemFixture({ entryId: 'untouched', recipyId: 'other' });
    service.setCurrentUser(seedUser({ plannedRecipies: [existing, untouched] }));
    const previous = createCalendarItemFixture({ id: 'recipe-1', portions: 2, amountPerPortion: 250, endTime: date });
    const next = createCalendarItemFixture({
      id: 'recipe-9', name: 'Updated display', portions: 3, amountPerPortion: 300,
      endTime: new Date('2026-05-02T12:00:00Z'), entryId: 'new-entry',
    });

    service.updateRecipyInCalendar(previous, next);

    const saved = {
      recipyId: 'recipe-9', portions: 3, amountPerPortion: 300,
      endTime: next.endTime, entryId: 'new-entry',
    };
    expectPending({ plannedRecipies: [saved, untouched] });
    emitSuccessfulUpdate();
    expect(ui.showSuccessMessage).toHaveBeenCalledWith('Updated display оновлено');
  });

  it('removes every calendar recipe matching all current identity fields', () => {
    const date = new Date('2026-05-01T12:00:00.000Z');
    const target = createCalendarDatabaseItemFixture({
      recipyId: 'recipe-1', portions: 2, amountPerPortion: 250, endTime: date,
    });
    const sameDifferentEntry = { ...target, entryId: 'different-entry' };
    const kept = createCalendarDatabaseItemFixture({ recipyId: 'kept' });
    service.setCurrentUser(seedUser({ plannedRecipies: [target, sameDifferentEntry, kept] }));
    const display = createCalendarItemFixture({ id: 'recipe-1', portions: 2, amountPerPortion: 250, endTime: date, name: 'Target' });

    service.removeRecipyFromCalendar(display);

    expectPending({ plannedRecipies: [kept] });
    emitSuccessfulUpdate();
    expect(ui.showSuccessMessage).toHaveBeenCalledWith('Target видалено');
  });

  it('deletes only planned recipes before an earlier date and only for admins', () => {
    const older = createCalendarDatabaseItemFixture({ recipyId: 'older', endTime: new Date('2026-01-01T12:00:00Z') });
    const sameDay = createCalendarDatabaseItemFixture({ recipyId: 'same', endTime: new Date('2026-02-01T18:00:00Z') });
    const newer = createCalendarDatabaseItemFixture({ recipyId: 'newer', endTime: new Date('2026-03-01T12:00:00Z') });
    const cutoff = new Date('2026-02-01T08:00:00Z');
    service.setCurrentUser(seedUser({ role: Role.Admin, plannedRecipies: [older, sameDay, newer] }));

    service.removePlannedRecipiesOlderThan(cutoff);

    expectPending({ plannedRecipies: [sameDay, newer] });
    emitSuccessfulUpdate();
    expect(ui.showSuccessMessage).toHaveBeenCalledWith(`Дані до ${cutoff.toDateString()} видалено`);

    api.updateUser.mockClear();
    service.setCurrentUser(seedUser({ role: Role.User, plannedRecipies: [older] }));
    service.removePlannedRecipiesOlderThan(cutoff);
    expect(api.updateUser).not.toHaveBeenCalled();
  });

  it('keeps planned data unchanged when calendar persistence fails and cleans loading', () => {
    const user = seedUser();
    service.setCurrentUser(user);
    const added = createCalendarItemFixture({ name: 'Rejected' });

    service.addRecipyToCalendar(added);
    api.updateUser$.error(new Error('calendar offline'));

    expect(service.userPlannedRecipies()).toBe(user.plannedRecipies);
    expect(ui.isLoading()).toBe(false);
    expect(ui.setError).toHaveBeenCalledWith('Не вдалось зберегти: calendar offline');
    expect(ui.showSuccessMessage).not.toHaveBeenCalled();
  });
});
