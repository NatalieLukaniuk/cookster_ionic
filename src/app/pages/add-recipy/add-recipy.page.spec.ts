import { Component } from '@angular/core';
import { describe, expect, it, vi } from 'vitest';

import { createRoutedComponent } from 'src/testing/mocks';

import { AddRecipyPage } from './add-recipy.page';

@Component({
  selector: 'app-header',
  template: '<ion-header><ng-content></ng-content></ion-header>',
})
class HeaderStubComponent {}

@Component({ selector: 'app-recipy-constructor', template: '<section>constructor shell</section>' })
class RecipyConstructorStubComponent {}

describe('AddRecipyPage thin route shell', () => {
  it('creates without requests and delegates to the recipe constructor', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const fetch = vi.spyOn(globalThis, 'fetch');
    const fixture = await createRoutedComponent(
      AddRecipyPage,
      [HeaderStubComponent, RecipyConstructorStubComponent],
    );

    const element = fixture.nativeElement as HTMLElement;
    expect(fixture.componentInstance).toBeTruthy();
    expect(element.querySelector('ion-header')).not.toBeNull();
    expect(element.querySelector('ion-content')).not.toBeNull();
    expect(element.querySelector('ion-footer')).not.toBeNull();
    expect(element.querySelector('app-recipy-constructor')).not.toBeNull();
    expect(fetch).not.toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalled();
  });
});
