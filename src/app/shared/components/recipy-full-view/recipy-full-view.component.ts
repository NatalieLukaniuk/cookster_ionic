import {
  Component,
  ElementRef,
  Input,
  ViewChild,
  OnChanges,
  SimpleChanges,
  EventEmitter,
  Output,
} from '@angular/core';
import { Recipy } from 'src/app/models/recipies.models';
import { ItemOption } from '../ingredient/ingredient.component';
import { LayoutService } from 'src/app/services/layout.service';
@Component({
  selector: 'app-recipy-full-view',
  templateUrl: './recipy-full-view.component.html',
  styleUrls: ['./recipy-full-view.component.scss'],
})
export class RecipyFullViewComponent implements OnChanges {
  @Input() recipy: Recipy | undefined | null;

  @Input() portions: number = 4;
  @Input() amountPerPortion: number = 200;

  @Output() portionsChanged = new EventEmitter<{
    portions: number;
    amountPerPortion: number;
  }>();

  ingredStartOptions: ItemOption[] = [];

  isLandscape$ = this.layoutService.getIsLandscape();

  isBig = this.layoutService.getIsBigScreen();

  @ViewChild('header') header: ElementRef | undefined;

  tabs = [
    { value: 'ingredients', icon: '', name: 'Інгридієнти' },
    { value: 'steps', icon: '', name: 'Приготування' },
    { value: 'info', icon: '', name: 'Інфо' },
  ];

  currentTab = this.tabs[0].value;

  selectedStepId = 0;

  constructor(private layoutService: LayoutService) { }

  ngOnChanges(_changes: SimpleChanges): void {
    if (this.header) {
      const root = document.documentElement;
      root.style.setProperty(
        '--header-height',
        `${this.header.nativeElement.offsetHeight + 30}px`,
      );
    }
  }

  onTabChange(event: { detail: { value?: unknown } }): void {
    const value = event.detail.value;
    if (typeof value === 'string' && this.tabs.some(tab => tab.value === value)) {
      this.currentTab = value;
    }
  }

  onPortionsChanged(event: { portions: number; amountPerPortion: number }): void {
    const portions = Number.isFinite(event.portions)
      ? Math.max(1, event.portions)
      : this.portions;
    const amountPerPortion = Number.isFinite(event.amountPerPortion)
      ? Math.max(1, event.amountPerPortion)
      : this.amountPerPortion;

    this.portionsChanged.emit({ portions, amountPerPortion });
  }
}
