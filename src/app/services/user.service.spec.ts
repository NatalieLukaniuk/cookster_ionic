import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { config } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { User } from 'src/app/models/auth.models';
import {
  createAuthApiServiceMock,
  createUiServiceMock,
  createUserDataServiceMock,
  createUserFixture,
  createUserMappingFixture,
} from 'src/testing/mocks';
import { AuthApiService } from './auth-api.service';
import { UiService } from './ui.service';
import { UserDataService } from './user-data.service';
import { UserService } from './user.service';

type UserDetailsUpdater = {
  updateUserDetailsFromMyDatabase: (newData: Partial<User>) => import('rxjs').Observable<User | null>;
};

describe('UserService state persistence', () => {
  let service: UserService;
  let api: ReturnType<typeof createAuthApiServiceMock>;
  let ui: ReturnType<typeof createUiServiceMock>;
  let userData: ReturnType<typeof createUserDataServiceMock>;

  beforeEach(() => {
    api = createAuthApiServiceMock();
    ui = createUiServiceMock();
    userData = createUserDataServiceMock();
    TestBed.configureTestingModule({
      providers: [
        UserService,
        { provide: AuthApiService, useValue: api },
        { provide: UiService, useValue: ui },
        { provide: UserDataService, useValue: userData },
      ],
    });
    service = TestBed.inject(UserService);
  });

  it('keeps current user state pending, stores mappings, and loads the mapped user separately', () => {
    const authUser = createUserFixture({ uid: 'firebase-target' });
    const mapping = createUserMappingFixture({ firebaseId: authUser.uid, cooksterId: 'cookster-target' });

    service.getUserData(authUser);

    expect(service.allUsersMapping).toEqual([]);
    expect(api.getAllUsers).toHaveBeenCalledOnce();
    api.allUsers$.next([mapping]);
    expect(service.allUsersMapping).toEqual([mapping]);
    expect(api.getUser).toHaveBeenCalledWith('cookster-target');
    expect(userData.setCurrentUser).not.toHaveBeenCalled();
    const persisted = createUserFixture({ id: 'cookster-target', uid: authUser.uid });
    api.user$.next(persisted);
    api.user$.complete();
    expect(userData.setCurrentUser).toHaveBeenCalledOnce();
    expect(userData.setCurrentUser).toHaveBeenCalledWith(persisted);
    expect(userData.currentUser()).toEqual(persisted);
  });

  it('reports a missing mapping and never starts the user-detail request', () => {
    service.getUserData(createUserFixture({ uid: 'unknown-user' }));

    api.allUsers$.next([createUserMappingFixture()]);

    expect(api.getUser).not.toHaveBeenCalled();
    expect(userData.setCurrentUser).not.toHaveBeenCalled();
    expect(ui.setError).toHaveBeenCalledWith('no such user found');
  });

  it('loads current user data without replacing the signal state until a value arrives', () => {
    const previous = createUserFixture({ id: 'previous' });
    userData.currentUser.set(previous);

    service.getCurrentUserData('next-user');

    expect(userData.currentUser()).toBe(previous);
    const next = createUserFixture({ id: 'next-user' });
    api.user$.next(next);
    api.user$.complete();
    expect(userData.currentUser()).toBe(next);
  });

  it('does not replace a current user when the detail or mapping load rejects', async () => {
    const previous = createUserFixture({ id: 'previous' });
    userData.currentUser.set(previous);
    const unhandled: unknown[] = [];
    const previousHandler = config.onUnhandledError;
    config.onUnhandledError = error => unhandled.push(error);

    try {
      service.getCurrentUserData('rejected-user');
      api.user$.error(new Error('detail offline'));
      expect(userData.currentUser()).toBe(previous);

      service.getUserData(createUserFixture({ uid: 'mapping-offline' }));
      api.allUsers$.error(new Error('mapping offline'));
      expect(userData.currentUser()).toBe(previous);
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(unhandled).toHaveLength(2);
    } finally {
      config.onUnhandledError = previousHandler;
    }
  });

  it('adds registration data, persists the complete mapping, and then loads the generated user', () => {
    const existing = createUserMappingFixture({ cooksterId: 'existing' });
    service.allUsersMapping = [existing];

    service.addUser({ currentUser: { email: 'new@example.com', uid: 'firebase-new' } });

    expect(api.addUser).toHaveBeenCalledWith({
      email: 'new@example.com',
      recipies: [],
      uid: 'firebase-new',
    });
    expect(api.addNewUser).not.toHaveBeenCalled();
    api.addUser$.next({ name: 'cookster-new' });
    api.addUser$.complete();
    const expectedMappings = [
      existing,
      { email: 'new@example.com', firebaseId: 'firebase-new', cooksterId: 'cookster-new' },
    ];
    expect(api.addNewUser).toHaveBeenCalledWith(expectedMappings);
    expect(service.allUsersMapping).toEqual([existing]);
    expect(api.getUser).not.toHaveBeenCalled();

    api.addNewUser$.next(expectedMappings);
    api.addNewUser$.complete();
    expect(ui.showSuccessMessage).toHaveBeenCalledWith('Your registration was successful');
    expect(api.getUser).toHaveBeenCalledWith('cookster-new');
    expect(userData.setCurrentUser).not.toHaveBeenCalled();
  });

  it('delegates user-detail updates only when a current user ID is available', () => {
    const id = signal<string | null>(null);
    service.$currentUserId = id.asReadonly();
    const updater = service as unknown as UserDetailsUpdater;

    let withoutId: User | null | undefined;
    updater.updateUserDetailsFromMyDatabase({ email: 'ignored@example.com' }).subscribe(value => {
      withoutId = value;
    });
    expect(withoutId).toBeNull();
    expect(api.updateUser).not.toHaveBeenCalled();

    id.set('cookster-current');
    const update = { email: 'updated@example.com' };
    const result: User[] = [];
    updater.updateUserDetailsFromMyDatabase(update).subscribe(value => {
      if (value) result.push(value);
    });
    expect(api.updateUser).toHaveBeenCalledWith('cookster-current', update);
    api.updateUser$.next(createUserFixture({ id: 'cookster-current', ...update }));
    api.updateUser$.complete();
    expect(result).toEqual([createUserFixture({ id: 'cookster-current', ...update })]);
    expect(userData.setCurrentUser).not.toHaveBeenCalled();
  });
});
