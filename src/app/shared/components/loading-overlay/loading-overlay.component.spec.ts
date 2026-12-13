import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setComponentInputs } from 'src/testing/mocks';
import { LoadingOverlayComponent } from './loading-overlay.component';

const iconNames = (element: HTMLElement): Array<string | undefined> =>
  Array.from(element.querySelectorAll('ion-icon')).map(icon =>
    icon.getAttribute('name') ?? (icon as HTMLElement & { name?: string }).name,
  );

describe('LoadingOverlayComponent', () => {
  let fixture: ComponentFixture<LoadingOverlayComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [LoadingOverlayComponent],
      schemas: [NO_ERRORS_SCHEMA],
    });
    fixture = TestBed.createComponent(LoadingOverlayComponent);
  });

  it('renders visible by default with the default text and loading icons', () => {
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.hidden).toBe(false);
    expect(element.textContent).toContain('Cookster');
    expect(element.textContent).toContain('Organize your cooking!');
    expect(element.textContent).toContain('профіль');
    expect(element.textContent).toContain('рецепти');
    expect(element.textContent).toContain('продукти');
    expect(iconNames(element)).toEqual(['cloud-download-outline', 'cloud-download-outline', 'cloud-download-outline']);
  });

  it('renders supplied visibility and text inputs as values', () => {
    setComponentInputs(fixture, {
      isVisible: true,
      titleText: 'Loading',
      subtitleText: '',
    });
    const element = fixture.nativeElement as HTMLElement;

    expect(element.hidden).toBe(false);
    expect(element.textContent).toContain('Loading');
    expect(element.textContent).not.toContain('Organize your cooking!');
  });

  it('hides the overlay when isVisible is false', () => {
    setComponentInputs(fixture, { isVisible: false });

    expect((fixture.nativeElement as HTMLElement).hidden).toBe(true);
  });

  it('shows a completed icon for each loaded input independently', () => {
    setComponentInputs(fixture, {
      isUserLoaded: true,
      isRecipiesLoaded: false,
      isProductsLoaded: true,
    });

    expect(iconNames(fixture.nativeElement as HTMLElement))
      .toEqual(['checkmark-outline', 'cloud-download-outline', 'checkmark-outline']);
  });

  it('has no timer side effects after destruction', () => {
    vi.useFakeTimers();
    fixture.detectChanges();

    fixture.destroy();
    vi.runOnlyPendingTimers();

    expect(vi.getTimerCount()).toBe(0);
    vi.useRealTimers();
  });
});
