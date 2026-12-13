import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createShoppingListFixture,
  createShoppingListTimestampFixture,
  createUserDataServiceMock,
  createUserFixture,
  freezeClockAt,
} from 'src/testing/mocks';
import { UserDataService } from './user-data.service';
import { ShoppingListService } from './shopping-list.service';

describe('ShoppingListService domain persistence', () => {
  let service: ShoppingListService;
  let userData: ReturnType<typeof createUserDataServiceMock>;
  let restoreClock: (() => void) | undefined;

  beforeEach(() => {
    localStorage.clear();
    userData = createUserDataServiceMock();
    TestBed.configureTestingModule({
      providers: [
        ShoppingListService,
        { provide: UserDataService, useValue: userData },
      ],
    });
    service = TestBed.inject(ShoppingListService);
  });

  afterEach(() => {
    restoreClock?.();
    localStorage.clear();
  });

  it('delegates the complete shopping-list array to user-data persistence', () => {
    const lists = [createShoppingListFixture({ name: 'First' }), createShoppingListFixture({ name: 'Second' })];

    service.updateShoppingList(lists);

    expect(userData.updateShoppingLists).toHaveBeenCalledTimes(1);
    expect(userData.updateShoppingLists).toHaveBeenCalledWith(lists);
  });

  it('exposes rejected user-data persistence without changing cached lists or timestamps', () => {
    const existing = [createShoppingListFixture({ name: 'Cached' })];
    userData.setCurrentUser(createUserFixture({ shoppingLists: existing }));
    localStorage.setItem('shopping-list-timestamp', JSON.stringify([
      createShoppingListTimestampFixture({ name: 'Cached' }),
    ]));
    service.loadTimestamps();
    const timestamps = service.shoppingListTimestamps();
    const rejected = new Error('offline');
    userData.updateShoppingLists.mockImplementation(() => {
      throw rejected;
    });

    expect(() => service.updateShoppingList([createShoppingListFixture({ name: 'New' })])).toThrow(rejected);
    expect(userData.userShoppingLists()).toBe(existing);
    expect(service.shoppingListTimestamps()).toBe(timestamps);
  });

  it('loads missing and empty persisted timestamp arrays as empty state', () => {
    service.loadTimestamps();
    expect(service.shoppingListTimestamps()).toEqual([]);

    localStorage.setItem('shopping-list-timestamp', '[]');
    service.loadTimestamps();
    expect(service.shoppingListTimestamps()).toEqual([]);
  });

  it('loads typed persisted timestamp fixtures without cloning their values', () => {
    const timestamps = [
      createShoppingListTimestampFixture({ name: 'A' }),
      createShoppingListTimestampFixture({ name: 'B', lastUsed: 'Fri, 02 Jan 2026 12:00:00 GMT' }),
    ];
    localStorage.setItem('shopping-list-timestamp', JSON.stringify(timestamps));

    service.loadTimestamps();

    expect(service.shoppingListTimestamps()).toEqual(timestamps);
  });

  it('keeps the previous signal state and surfaces malformed persisted data errors', () => {
    const timestamp = createShoppingListTimestampFixture({ name: 'Kept' });
    localStorage.setItem('shopping-list-timestamp', JSON.stringify([timestamp]));
    service.loadTimestamps();
    const previous = service.shoppingListTimestamps();
    localStorage.setItem('shopping-list-timestamp', '{malformed');

    expect(() => service.loadTimestamps()).toThrow();
    expect(service.shoppingListTimestamps()).toBe(previous);
  });

  it('appends and persists a new list timestamp at the resettable current time', () => {
    restoreClock = freezeClockAt('2026-06-01T12:30:00.000Z');

    service.updateTimeStamp(createShoppingListFixture({ name: 'New list' }));

    const expected = [
      createShoppingListTimestampFixture({ name: 'New list', lastUsed: 'Mon, 01 Jun 2026 12:30:00 GMT' }),
    ];
    expect(service.shoppingListTimestamps()).toEqual(expected);
    expect(JSON.parse(localStorage.getItem('shopping-list-timestamp') ?? 'null')).toEqual(expected);
  });

  it('updates only an existing list timestamp and preserves the timestamp array order', () => {
    restoreClock = freezeClockAt('2026-07-01T08:15:00.000Z');
    const first = createShoppingListTimestampFixture({ name: 'First', lastUsed: 'Wed, 01 Jan 2025 00:00:00 GMT' });
    const target = createShoppingListTimestampFixture({ name: 'Target', lastUsed: 'Thu, 02 Jan 2025 00:00:00 GMT' });
    localStorage.setItem('shopping-list-timestamp', JSON.stringify([first, target]));
    service.loadTimestamps();

    service.updateTimeStamp(createShoppingListFixture({ name: 'Target' }));

    expect(service.shoppingListTimestamps()).toEqual([
      first,
      { ...target, lastUsed: 'Wed, 01 Jul 2026 08:15:00 GMT' },
    ]);
  });

  it('surfaces local-storage write errors and leaves both in-memory and persisted timestamps untouched', () => {
    const original = createShoppingListTimestampFixture({ name: 'Original' });
    localStorage.setItem('shopping-list-timestamp', JSON.stringify([original]));
    service.loadTimestamps();
    const previous = service.shoppingListTimestamps();
    const rejected = new Error('storage blocked');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw rejected;
    });

    expect(() => service.updateTimeStamp(createShoppingListFixture({ name: 'New' }))).toThrow(rejected);
    expect(service.shoppingListTimestamps()).toBe(previous);
    expect(JSON.parse(localStorage.getItem('shopping-list-timestamp') ?? 'null')).toEqual([original]);
  });

  it('sorts newest timestamps first, uses stable order for equal timestamps and missing ties, and returns the input array', () => {
    const old = createShoppingListFixture({ name: 'Old' });
    const equalFirst = createShoppingListFixture({ name: 'Equal first' });
    const equalSecond = createShoppingListFixture({ name: 'Equal second' });
    const missingFirst = createShoppingListFixture({ name: 'Missing first' });
    const newest = createShoppingListFixture({ name: 'Newest' });
    const missingSecond = createShoppingListFixture({ name: 'Missing second' });
    const list = [old, equalFirst, missingFirst, newest, equalSecond, missingSecond];
    const timestamps = [
      createShoppingListTimestampFixture({ name: 'Old', lastUsed: 'Wed, 01 Jan 2020 00:00:00 GMT' }),
      createShoppingListTimestampFixture({ name: 'Equal first', lastUsed: 'Thu, 01 Jan 2026 00:00:00 GMT' }),
      createShoppingListTimestampFixture({ name: 'Equal second', lastUsed: 'Thu, 01 Jan 2026 00:00:00 GMT' }),
      createShoppingListTimestampFixture({ name: 'Newest', lastUsed: 'Fri, 01 Jan 2027 00:00:00 GMT' }),
    ];

    const result = service.sortListByTimestamps(list, timestamps);

    expect(result).toBe(list);
    expect(result).toEqual([newest, equalFirst, equalSecond, old, missingFirst, missingSecond]);
  });
});
