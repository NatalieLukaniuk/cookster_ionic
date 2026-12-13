import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { makeFile } from 'src/testing/mocks';
import { FileUploadComponent } from './file-upload.component';

const firebaseStorage = vi.hoisted(() => ({
  getStorage: vi.fn(),
  ref: vi.fn(),
  uploadBytes: vi.fn(),
}));

vi.mock('firebase/storage', () => firebaseStorage);

describe('FileUploadComponent', () => {
  let fixture: ComponentFixture<FileUploadComponent>;
  let component: FileUploadComponent;
  const storage = { kind: 'storage' };
  const rootRef = { kind: 'root-ref' };
  const recipesRef = { kind: 'recipes-ref' };
  const selectedFileRef = { kind: 'selected-file-ref' };

  function select(file: File | undefined): Event {
    const target = {
      files: {
        item: vi.fn(() => file ?? null),
      },
    } as unknown as HTMLInputElement;
    return { target } as unknown as Event;
  }

  beforeEach(async () => {
    firebaseStorage.getStorage.mockReturnValue(storage);
    firebaseStorage.ref
      .mockReturnValueOnce(rootRef)
      .mockReturnValueOnce(recipesRef)
      .mockReturnValue(selectedFileRef);
    firebaseStorage.uploadBytes.mockResolvedValue({ metadata: { name: 'stored-recipe.png' } });

    await TestBed.configureTestingModule({ declarations: [FileUploadComponent] })
      .overrideComponent(FileUploadComponent, { set: { template: '' } })
      .compileComponents();

    fixture = TestBed.createComponent(FileUploadComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('initializes the recipes storage reference in Firebase order', () => {
    expect(firebaseStorage.getStorage).toHaveBeenCalledOnce();
    expect(firebaseStorage.ref.mock.calls.slice(0, 2)).toEqual([
      [storage],
      [rootRef, 'recipies'],
    ]);
  });

  it('does nothing when no file is selected', async () => {
    const emitted = vi.fn();
    component.fileUploaded.subscribe(emitted);

    await component.onFileSelected(select(undefined));

    expect(firebaseStorage.uploadBytes).not.toHaveBeenCalled();
    expect(emitted).not.toHaveBeenCalled();
    expect(component.fileName).toBe('');
  });

  it('uploads a valid image by its selected name and emits the stored output name', async () => {
    const emitted = vi.fn();
    const file = makeFile('image', { name: 'family-dinner.jpg', type: 'image/jpeg' });
    component.fileUploaded.subscribe(emitted);

    await component.onFileSelected(select(file));

    expect(component.fileName).toBe('family-dinner.jpg');
    expect(firebaseStorage.ref).toHaveBeenLastCalledWith(recipesRef, 'family-dinner.jpg');
    expect(firebaseStorage.uploadBytes).toHaveBeenCalledOnce();
    expect(firebaseStorage.uploadBytes).toHaveBeenCalledWith(selectedFileRef, file);
    expect(emitted).toHaveBeenCalledOnce();
    expect(emitted).toHaveBeenCalledWith('stored-recipe.png');
  });

  it.each([
    ['empty image', makeFile('empty')],
    ['non-image', makeFile('non-image')],
    ['oversized image', makeFile('oversized')],
  ])('rejects an %s without uploading or emitting', async (_label, file) => {
    const emitted = vi.fn();
    component.fileUploaded.subscribe(emitted);

    await component.onFileSelected(select(file));

    expect(firebaseStorage.uploadBytes).not.toHaveBeenCalled();
    expect(emitted).not.toHaveBeenCalled();
  });

  it('does not emit when Firebase Storage rejects the upload', async () => {
    const emitted = vi.fn();
    component.fileUploaded.subscribe(emitted);
    firebaseStorage.uploadBytes.mockRejectedValueOnce(new Error('network unavailable'));

    await expect(component.onFileSelected(select(makeFile('image')))).resolves.toBeUndefined();

    expect(emitted).not.toHaveBeenCalled();
  });

  it('emits only the most recently selected upload when requests finish out of order', async () => {
    let resolveFirst!: (value: { metadata: { name: string } }) => void;
    let resolveSecond!: (value: { metadata: { name: string } }) => void;
    firebaseStorage.uploadBytes
      .mockImplementationOnce(() => new Promise(resolve => { resolveFirst = resolve; }))
      .mockImplementationOnce(() => new Promise(resolve => { resolveSecond = resolve; }));
    const emitted = vi.fn();
    component.fileUploaded.subscribe(emitted);

    const firstUpload = component.onFileSelected(select(makeFile('image', { name: 'first.png' })));
    const secondUpload = component.onFileSelected(select(makeFile('image', { name: 'second.png' })));
    resolveSecond({ metadata: { name: 'second.png' } });
    await secondUpload;
    resolveFirst({ metadata: { name: 'first.png' } });
    await firstUpload;

    expect(emitted).toHaveBeenCalledOnce();
    expect(emitted).toHaveBeenCalledWith('second.png');
    expect(component.fileName).toBe('second.png');
  });

  it('marks an invalid newer selection as current so an older pending upload cannot emit', async () => {
    let resolveUpload!: (value: { metadata: { name: string } }) => void;
    firebaseStorage.uploadBytes.mockImplementationOnce(() => new Promise(resolve => {
      resolveUpload = resolve;
    }));
    const emitted = vi.fn();
    component.fileUploaded.subscribe(emitted);

    const upload = component.onFileSelected(select(makeFile('image', { name: 'pending.png' })));
    await component.onFileSelected(select(makeFile('non-image')));
    resolveUpload({ metadata: { name: 'pending.png' } });
    await upload;

    expect(emitted).not.toHaveBeenCalled();
  });
});
