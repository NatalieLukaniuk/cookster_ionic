import { Component } from '@angular/core';
import { By } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';

import { createRoutedComponent } from 'src/testing/mocks';
import { AdminPage } from './admin.page';

@Component({
  selector: 'app-header',
  template: '<ion-header><ng-content></ng-content></ion-header>',
})
class HeaderStubComponent {}

describe('AdminPage thin route shell', () => {
  it('creates without requests and owns the Ionic navigation shell', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const fetch = vi.spyOn(globalThis, 'fetch');
    const fixture = await createRoutedComponent(AdminPage, [HeaderStubComponent]);

    const element = fixture.nativeElement as HTMLElement;
    expect(fixture.componentInstance).toBeTruthy();
    expect(element.querySelector('ion-header')).not.toBeNull();
    expect(element.querySelector('ion-content')).not.toBeNull();
    expect(element.querySelector('ion-footer')).not.toBeNull();
    expect(element.querySelectorAll('ion-item')).toHaveLength(6);

    const item = fixture.debugElement.queryAll(By.directive(RouterLink))[0];
    expect(item.injector.get(RouterLink).urlTree?.toString()).toBe('/tabs/admin/recipies');

    expect(fetch).not.toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('renders an empty menu and a populated menu without fetching', async () => {
    const fixture = await createRoutedComponent(AdminPage, [HeaderStubComponent]);
    fixture.componentInstance.pages = [];
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('ion-item')).toHaveLength(0);

    fixture.componentInstance.pages = [{ name: 'Comments', path: 'recipies-comments' }];
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelectorAll('ion-item')).toHaveLength(1);
    expect(element.textContent).toContain('Comments');
  });
});
