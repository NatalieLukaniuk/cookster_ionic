import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createImageBlobFixture, createImageUrlFixture, setComponentInputs } from 'src/testing/mocks';
import { ImageComponent, ImageType } from './image.component';

describe('ImageComponent', () => {
  let fixture: ComponentFixture<ImageComponent>;
  const objectUrl = 'blob:https://example.test/recipe-image';

  beforeEach(() => {
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => objectUrl),
      revokeObjectURL: vi.fn(),
    });
    TestBed.configureTestingModule({ declarations: [ImageComponent] });
    fixture = TestBed.createComponent(ImageComponent);
  });

  afterEach(() => vi.unstubAllGlobals());

  it.each(Object.values(ImageType).filter(value => typeof value === 'number'))(
    'builds the recipe source for image type %s',
    imageType => {
      setComponentInputs(fixture, { imageType: imageType as ImageType, imagePath: 'recipe.jpg' });

      expect((fixture.nativeElement as HTMLElement).querySelector('img')?.getAttribute('src'))
        .toBe(`${fixture.componentInstance.recipiesBasePath}recipe.jpg${fixture.componentInstance.mediaStuff}`);
    },
  );

  it('preserves complete remote and data URLs as sources', () => {
    const remoteUrl = createImageUrlFixture();
    setComponentInputs(fixture, { imagePath: remoteUrl });
    expect((fixture.nativeElement as HTMLElement).querySelector('img')?.getAttribute('src')).toBe(remoteUrl);

    const dataUrl = 'data:image/png;base64,AA==';
    setComponentInputs(fixture, { imagePath: dataUrl });
    expect((fixture.nativeElement as HTMLElement).querySelector('img')?.getAttribute('src')).toBe(dataUrl);
  });

  it('creates an object URL for blob input and revokes it on replacement', () => {
    const blob = createImageBlobFixture();
    setComponentInputs(fixture, { imagePath: blob });

    expect(URL.createObjectURL).toHaveBeenCalledWith(blob);
    expect((fixture.nativeElement as HTMLElement).querySelector('img')?.getAttribute('src')).toBe(objectUrl);

    setComponentInputs(fixture, { imagePath: 'next.jpg' });
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(objectUrl);
  });

  it('removes the prior source when the image path becomes empty', () => {
    setComponentInputs(fixture, { imagePath: 'recipe.jpg' });
    expect((fixture.nativeElement as HTMLElement).querySelector('img')).not.toBeNull();

    setComponentInputs(fixture, { imagePath: '' });

    expect(fixture.componentInstance.url).toBeUndefined();
    expect((fixture.nativeElement as HTMLElement).querySelector('img')).toBeNull();
  });

  it('keeps the wrapper renderable when no source is provided', () => {
    setComponentInputs(fixture, { imagePath: undefined });

    expect((fixture.nativeElement as HTMLElement).querySelector('.wrapper')).not.toBeNull();
    expect((fixture.nativeElement as HTMLElement).querySelector('img')).toBeNull();
  });

  it('falls back to the empty wrapper after an image source failure', () => {
    setComponentInputs(fixture, { imagePath: 'missing.jpg' });
    const image = (fixture.nativeElement as HTMLElement).querySelector('img');

    image?.dispatchEvent(new Event('error'));
    fixture.detectChanges();

    expect(fixture.componentInstance.url).toBeUndefined();
    expect((fixture.nativeElement as HTMLElement).querySelector('img')).toBeNull();
  });

  it('uses the print rendering branch without hard-coded source handling', () => {
    setComponentInputs(fixture, { imagePath: 'print.jpg', isPrint: true });

    expect((fixture.nativeElement as HTMLElement).querySelector('img')?.getAttribute('src'))
      .toContain('print.jpg');
  });

  it('revokes an owned object URL when destroyed', () => {
    setComponentInputs(fixture, { imagePath: createImageBlobFixture() });

    fixture.destroy();

    expect(URL.revokeObjectURL).toHaveBeenCalledWith(objectUrl);
  });
});
