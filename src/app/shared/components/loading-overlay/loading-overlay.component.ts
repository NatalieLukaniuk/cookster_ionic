import { Component, HostBinding, Input } from '@angular/core';

@Component({
  selector: 'app-loading-overlay',
  templateUrl: './loading-overlay.component.html',
  styleUrls: ['./loading-overlay.component.scss'],
})
export class LoadingOverlayComponent {
  @Input() isVisible = true;
  @Input() isUserLoaded: boolean = false;
  @Input() isRecipiesLoaded: boolean = false;
  @Input() isProductsLoaded: boolean = false;
  @Input() titleText: string = 'Cookster';
  @Input() subtitleText: string = 'Organize your cooking!';

  @HostBinding('hidden')
  get isHidden(): boolean {
    return !this.isVisible;
  }
}
