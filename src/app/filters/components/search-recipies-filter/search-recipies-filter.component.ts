import { Component, Input, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FiltersService } from '../../services/filters.service';
import { BehaviorSubject, debounceTime, Subscription } from 'rxjs';
import { IonSearchbar } from '@ionic/angular';

@Component({
  selector: 'app-search-recipies-filter',
  templateUrl: './search-recipies-filter.component.html',
  styleUrls: ['./search-recipies-filter.component.scss'],
})
export class SearchRecipiesFilterComponent implements OnInit, OnDestroy {
  @Input() isClearOnDestroy = true;

  searchInput$ = new BehaviorSubject<string>('');
  value = '';
  sub = new Subscription();

  @ViewChild('searchbar') searchbar: IonSearchbar | undefined;

  constructor(private readonly filtersService: FiltersService) {}

  ngOnDestroy(): void {
    if (this.isClearOnDestroy) {
      this.clear();
    }
    this.sub.unsubscribe();
  }

  ngOnInit(): void {
    this.value = this.filtersService.getCurrentFilters().search;
    this.sub.add(
      this.searchInput$.pipe(debounceTime(100)).subscribe(searchKey => {
        this.filtersService.toggleSearch(searchKey);
      }),
    );
    this.sub.add(
      this.filtersService.clearSearch$.subscribe(() => {
        if (this.searchbar) {
          this.searchbar.value = '';
        }
      }),
    );
  }

  onSearch(event: CustomEvent<{ value?: string | null }>): void {
    this.searchInput$.next(event.detail.value ?? '');
  }

  clear(): void {
    this.searchInput$.next('');
  }
}
