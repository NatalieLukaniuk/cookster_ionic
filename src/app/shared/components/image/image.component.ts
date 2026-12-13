import { Component, Input, OnChanges, OnDestroy } from '@angular/core';

export enum ImageType {
  RecipyMain,
}

@Component({
  selector: 'app-image',
  templateUrl: './image.component.html',
  styleUrls: ['./image.component.scss'],
})
export class ImageComponent implements OnChanges, OnDestroy {
  @Input() imageType: ImageType = ImageType.RecipyMain;
  @Input() imagePath: string | Blob | null | undefined;
  @Input() isPrint = false;

  recipiesBasePath =
    'https://firebasestorage.googleapis.com/v0/b/cookster-12ac8.appspot.com/o/recipies%2F';
  mediaStuff = '?alt=media';
  url: string | undefined;
  private ownedObjectUrl: string | undefined;

  ngOnChanges(): void {
    this.releaseObjectUrl();
    this.url = this.resolveUrl(this.imagePath);
  }

  ngOnDestroy(): void {
    this.releaseObjectUrl();
  }

  onImageError(): void {
    this.releaseObjectUrl();
    this.url = undefined;
  }

  private resolveUrl(source: string | Blob | null | undefined): string | undefined {
    if (source instanceof Blob) {
      this.ownedObjectUrl = URL.createObjectURL(source);
      return this.ownedObjectUrl;
    }

    const path = source?.trim();
    if (!path) {
      return undefined;
    }
    if (/^(?:https?:|data:|blob:)/i.test(path)) {
      return path;
    }
    return `${this.recipiesBasePath}${path}${this.mediaStuff}`;
  }

  private releaseObjectUrl(): void {
    if (this.ownedObjectUrl) {
      URL.revokeObjectURL(this.ownedObjectUrl);
      this.ownedObjectUrl = undefined;
    }
  }
}
