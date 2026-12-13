import { Component, EventEmitter, Output } from '@angular/core';
import { getStorage, ref, uploadBytes } from 'firebase/storage';

const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;

@Component({
  selector: 'app-file-upload',
  templateUrl: './file-upload.component.html',
  styleUrls: ['./file-upload.component.scss'],
})
export class FileUploadComponent {
  @Output() fileUploaded = new EventEmitter<string>(); // emits file name

  fileName = '';
  storage = getStorage();
  storageRef = ref(this.storage);
  recipiesRef = ref(this.storageRef, 'recipies');

  private uploadOrder = 0;

  async onFileSelected(event: Event): Promise<void> {
    const uploadOrder = ++this.uploadOrder;
    const target = event.target as HTMLInputElement | null;
    const file = target?.files?.item(0);

    if (!file || !file.type.startsWith('image/') || file.size === 0 || file.size > MAX_IMAGE_SIZE_BYTES) {
      return;
    }

    this.fileName = file.name;
    const fileRef = ref(this.recipiesRef, this.fileName);

    try {
      const result = await uploadBytes(fileRef, file);
      if (uploadOrder === this.uploadOrder) {
        this.fileUploaded.emit(result.metadata.name);
      }
    } catch {
      // Upload failures are non-emitting so consumers retain their previous image.
    }
  }
}
