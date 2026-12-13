import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Role } from 'src/app/models/auth.models';
import {
  createUiServiceMock,
  createUserDataServiceMock,
  createUserServiceMock,
} from 'src/testing/mocks';
import { AuthService } from './auth.service';
import { UiService } from './ui.service';
import { UserDataService } from './user-data.service';
import { UserService } from './user.service';

interface FirebaseUserMock {
  email: string | null;
  uid: string;
}

type AuthObserver = (user: FirebaseUserMock | null) => void;

const firebaseAuth = vi.hoisted(() => ({
  signInWithEmailAndPassword: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  signOut: vi.fn(),
  onAuthStateChanged: vi.fn<(callback: AuthObserver) => () => void>(),
  getAuth: vi.fn(),
}));

vi.mock('firebase/auth', () => firebaseAuth);

describe('AuthService Firebase state transitions', () => {
  let service: AuthService;
  let ui: ReturnType<typeof createUiServiceMock>;
  let userData: ReturnType<typeof createUserDataServiceMock>;
  let userService: ReturnType<typeof createUserServiceMock>;
  const auth = {
    currentUser: null as FirebaseUserMock | null,
    onAuthStateChanged: firebaseAuth.onAuthStateChanged,
  };

  beforeEach(() => {
    ui = createUiServiceMock();
    userData = createUserDataServiceMock();
    userService = createUserServiceMock();
    firebaseAuth.getAuth.mockReturnValue(auth);
    firebaseAuth.onAuthStateChanged.mockImplementation(callback => {
      callback(auth.currentUser);
      return vi.fn();
    });
    TestBed.configureTestingModule({
      providers: [
        AuthService,
        { provide: UiService, useValue: ui },
        { provide: UserDataService, useValue: userData },
        { provide: UserService, useValue: userService },
      ],
    });
    service = TestBed.inject(AuthService);
  });

  it('registers, forwards the Firebase user, and persists registration data with the same auth object', async () => {
    const firebaseUser: FirebaseUserMock = { email: 'register@example.com', uid: 'firebase-register' };
    auth.currentUser = firebaseUser;
    firebaseAuth.createUserWithEmailAndPassword.mockResolvedValue({ user: firebaseUser });

    service.registerUser(firebaseUser.email!, 'secret');
    await vi.waitFor(() => expect(userService.getUserData).toHaveBeenCalled());

    expect(firebaseAuth.createUserWithEmailAndPassword).toHaveBeenCalledWith(
      auth,
      'register@example.com',
      'secret',
    );
    expect(userService.userAtFirebaseAuthState()).toEqual({
      email: 'register@example.com',
      uid: 'firebase-register',
      role: Role.User,
    });
    expect(userService.addUser).toHaveBeenCalledWith(auth);
    expect(ui.setIsLoadingTrue).not.toHaveBeenCalled();
    expect(ui.setError).not.toHaveBeenCalled();
  });

  it('reports registration rejection and leaves prior user state intact', async () => {
    const prior = { email: 'prior@example.com', uid: 'prior', role: Role.User };
    userService.userAtFirebaseAuthState.set(prior);
    firebaseAuth.createUserWithEmailAndPassword.mockRejectedValue(new Error('registration denied'));

    service.registerUser('new@example.com', 'secret');
    await vi.waitFor(() => expect(ui.setError).toHaveBeenCalledWith('registration denied'));

    expect(userService.userAtFirebaseAuthState()).toBe(prior);
    expect(userService.addUser).not.toHaveBeenCalled();
  });

  it('keeps login loading active until success and processes the returned user', async () => {
    const firebaseUser: FirebaseUserMock = { email: 'login@example.com', uid: 'firebase-login' };
    let resolveLogin!: (credential: { user: FirebaseUserMock }) => void;
    firebaseAuth.signInWithEmailAndPassword.mockReturnValue(new Promise(resolve => {
      resolveLogin = resolve;
    }));

    service.loginUser(firebaseUser.email!, 'secret');

    expect(ui.isLoading()).toBe(true);
    expect(userService.getUserData).not.toHaveBeenCalled();
    resolveLogin({ user: firebaseUser });
    await vi.waitFor(() => expect(ui.setIsLoadingFalse).toHaveBeenCalledOnce());
    expect(userService.userAtFirebaseAuthState()?.role).toBe(Role.User);
    expect(userService.getUserData).toHaveBeenCalledWith({
      email: firebaseUser.email,
      uid: firebaseUser.uid,
      role: Role.User,
    });
  });

  it('clears loading and reports login rejection without changing auth user state', async () => {
    const prior = { email: 'prior@example.com', uid: 'prior', role: Role.Admin };
    userService.userAtFirebaseAuthState.set(prior);
    firebaseAuth.signInWithEmailAndPassword.mockRejectedValue(new Error('network unavailable'));

    service.loginUser('next@example.com', 'secret');
    await vi.waitFor(() => expect(ui.setError).toHaveBeenCalledWith('network unavailable'));

    expect(ui.isLoading()).toBe(false);
    expect(userService.userAtFirebaseAuthState()).toBe(prior);
    expect(userService.getUserData).not.toHaveBeenCalled();
  });

  it('clears current domain user and loading only after logout succeeds', async () => {
    let resolveLogout!: () => void;
    firebaseAuth.signOut.mockReturnValue(new Promise<void>(resolve => {
      resolveLogout = resolve;
    }));
    userData.currentUser.set({ email: 'active@example.com', uid: 'active', role: Role.User });

    service.logoutUser();

    expect(ui.isLoading()).toBe(true);
    expect(userData.currentUser()).not.toBeNull();
    resolveLogout();
    await vi.waitFor(() => expect(ui.setIsLoadingFalse).toHaveBeenCalledOnce());
    expect(userData.currentUser()).toBeNull();
    expect(firebaseAuth.signOut).toHaveBeenCalledWith(auth);
  });

  it('reports logout rejection without resetting the current user', async () => {
    const prior = { email: 'active@example.com', uid: 'active', role: Role.User };
    userData.currentUser.set(prior);
    firebaseAuth.signOut.mockRejectedValue(new Error('logout denied'));

    service.logoutUser();
    await vi.waitFor(() => expect(ui.setError).toHaveBeenCalledWith('logout denied'));

    expect(ui.isLoading()).toBe(false);
    expect(userData.currentUser()).toBe(prior);
  });

  it('normalizes a usable auth user to the user role and ignores an email-less user', () => {
    service.processIsLoggedIn({ email: 'user@example.com', uid: 'uid-1' });
    expect(userService.userAtFirebaseAuthState()).toEqual({
      email: 'user@example.com',
      uid: 'uid-1',
      role: Role.User,
    });

    userService.getUserData.mockClear();
    userService.userAtFirebaseAuthState.set(undefined);
    service.processIsLoggedIn({ email: null, uid: 'uid-2' } as unknown as { email: string; uid: string });
    expect(userService.userAtFirebaseAuthState()).toBeUndefined();
    expect(userService.getUserData).not.toHaveBeenCalled();
  });

  it('resets domain state on every not-logged-in transition and throws on a direct null login emission', () => {
    userData.currentUser.set({ email: 'active@example.com', uid: 'active', role: Role.Admin });
    service.processIsNotLoggedIn();
    service.processIsNotLoggedIn();
    expect(userData.resetCurrentUser).toHaveBeenCalledTimes(2);
    expect(userData.currentUser()).toBeNull();

    expect(() => service.processIsLoggedIn(null as unknown as { email: string; uid: string })).toThrow();
  });

  it('exposes configurable auth observer and permits repeated nullable user emissions', () => {
    const first: FirebaseUserMock = { email: 'one@example.com', uid: 'one' };
    const observer = vi.fn<(user: FirebaseUserMock | null) => void>();
    firebaseAuth.onAuthStateChanged.mockImplementationOnce(callback => {
      callback(first);
      callback(first);
      callback(null);
      callback(null);
      return vi.fn();
    });

    const unsubscribe = firebaseAuth.onAuthStateChanged(observer);

    expect(observer).toHaveBeenNthCalledWith(1, first);
    expect(observer).toHaveBeenNthCalledWith(2, first);
    expect(observer).toHaveBeenNthCalledWith(3, null);
    expect(observer).toHaveBeenNthCalledWith(4, null);
    expect(unsubscribe).toEqual(expect.any(Function));
  });
});
