/* tslint:disable:no-unused-variable */
import { async, ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DebugElement } from '@angular/core';
import { Component } from '@angular/core';
import { describe, expect, it, vi } from 'vitest';

import { createRoutedComponent } from 'src/testing/mocks';
import { RecipiesCommentsComponent } from './recipies-comments.component';

@Component({
  selector: 'app-header',
  template: '<ion-header><ng-content></ng-content></ion-header>',
})
class HeaderStubComponent {}

describe('RecipiesCommentsComponent thin route shell', () => {
  it('runs initialization once and renders the empty shell without requests', async () => {
    const init = vi.spyOn(RecipiesCommentsComponent.prototype, 'ngOnInit');
    const fetch = vi.spyOn(globalThis, 'fetch');
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const fixture = await createRoutedComponent(RecipiesCommentsComponent, [HeaderStubComponent]);

    fixture.detectChanges();
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    expect(init).toHaveBeenCalledTimes(1);
    expect(element.querySelector('ion-header')).not.toBeNull();
    expect(element.querySelector('ion-content')).not.toBeNull();
    expect(element.querySelector('ion-footer')).not.toBeNull();
    expect(element.querySelector('ion-content')?.textContent?.trim()).toBe('');
    expect(fetch).not.toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('renders the populated header metadata while keeping the shell delegated', async () => {
    const fixture = await createRoutedComponent(RecipiesCommentsComponent, [HeaderStubComponent]);
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Коментарі до рецептів');
    expect(element.querySelector('ion-back-button')).not.toBeNull();
    expect(element.querySelector('ion-content')?.children).toHaveLength(0);
  });
});

describe.skip('RecipiesCommentsComponent', () => {
  let component: RecipiesCommentsComponent;
  let fixture: ComponentFixture<RecipiesCommentsComponent>;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      declarations: [ RecipiesCommentsComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => undefined);
});
