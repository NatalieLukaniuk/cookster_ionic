import { FiltersService } from './../../services/filters.service';
import { DataMappingService } from 'src/app/services/data-mapping.service';
import { Component, inject } from '@angular/core';
import { RecipySorting, RecipySortingDirection } from 'src/app/models/filters.models';
import { DishType } from 'src/app/models/recipies.models';
import { DEFAULT_SORTING, DEFAULT_SORTING_DIRECTION } from '../sorting-filter/sorting-filter.component';

@Component({
  selector: 'app-active-filters-widget',
  templateUrl: './active-filters-widget.component.html',
  styleUrls: ['./active-filters-widget.component.scss'],
})
export class ActiveFiltersWidgetComponent {
  filtersService = inject(FiltersService);

  $currentFilters = this.filtersService.getCurrentFilters;

  DEFAULT_SORTING = DEFAULT_SORTING;
  DEFAULT_SORTING_DIRECTION = DEFAULT_SORTING_DIRECTION;
  RecipySortingDirection = RecipySortingDirection;

  constructor(public recipiesService: DataMappingService) { }

  getTagsText(tag: number): string {
    return DishType[tag] ?? '';
  }

  removeTagToShow(tag: DishType): void {
    this.filtersService.toggleTagToShow(tag);
  }

  removeTagToExclude(tag: DishType): void {
    this.filtersService.toggleTagToExclude(tag);
  }

  removeIngrToInclude(tag: string): void {
    this.filtersService.toggleIngredsToshow(tag);
  }

  removeIngrToExclude(tag: string): void {
    this.filtersService.toggleIngredsToNotshow(tag);
  }

  getIngredientText(ingr: string): string {
    return this.recipiesService.getProductNameById(ingr);
  }

  removeCollection(collection: string): void {
    this.filtersService.toggleCollectionToShow(collection);
  }

  get isShowWidget(): boolean {
    return this.filtersService.isShowWidget();
  }

  removeSearch(): void {
    this.filtersService.clearSearch();
  }

  getOptionLabel(value: RecipySorting | string): string {
    switch (value) {
      case RecipySorting.Default: return 'без сортування';
      case RecipySorting.ByActivePreparationTime: return 'за активним часом приготування';
      case RecipySorting.ByLastPrepared: return 'за останнім приготуванням';
      case RecipySorting.ByTotalPreparationTime: return 'за загальним часом приготування';
      default: return '';
    }
  }

  clearSorting(): void {
    this.filtersService.resetSortingToDefault();
  }
}
