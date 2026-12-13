import { areObjectsEqual } from 'src/app/services/comparison';
import { DataMappingService } from './../../../services/data-mapping.service';
import { MeasuringUnit, NewRecipy } from './../../../models/recipies.models';

import {
  DishType,
  DraftRecipy,
  Ingredient,
  PreparationStep,
  Recipy,
} from '../../../models/recipies.models';
import {
  Component,
  Input,
  OnInit,
  OnChanges,
  SimpleChanges,
  OnDestroy,
  inject,
  input,
} from '@angular/core';

import {
  Complexity,
  ComplexityDescription,
} from 'src/app/models/recipies.models';
import { getUnitText } from 'src/app/pages/recipies/utils/recipy.utils';
import { ItemReorderEventDetail } from '@ionic/angular';
import { debounceTime, finalize, Subject, Subscription } from 'rxjs';
import { RecipiesService } from 'src/app/services/recipies.service';
import { UserDataService } from 'src/app/services/user-data.service';

const SAVE_CHANGES_AFTER = 5400;

@Component({
  selector: 'app-recipy-constructor',
  templateUrl: './recipy-constructor.component.html',
  styleUrls: ['./recipy-constructor.component.scss'],
})
export class RecipyConstructorComponent implements OnChanges, OnInit, OnDestroy {
  recipiesService = inject(RecipiesService);
  userDataService = inject(UserDataService);

  recipyToPatch = input<DraftRecipy | Recipy | undefined | null>(null);
  @Input() recipyToPatchOrder: number | undefined;

  $draftRecipies = this.userDataService.userDraftRecipies;
  $userEmail = this.userDataService.userEmail;
  $isAdmin = this.userDataService.isAdmin;

  tabs = [
    { value: 'info', icon: '', name: 'Інформація' },
    { value: 'ingredients', icon: '', name: 'Інгридієнти' },
    { value: 'steps', icon: '', name: 'Приготування' }
  ];

  changesDetected$ = new Subject<void>()

  get isPublished(): boolean {
    const recipyToPatch = this.recipyToPatch();
    return !!recipyToPatch && 'id' in recipyToPatch;
  }

  get isSavedDraft(): boolean {
    return !!(this.recipyToPatch() && this.recipyToPatchOrder);
  }

  recipyName = '';
  isSplitIntoGroups = false;
  complexity = Complexity.simple;
  selectedTags: DishType[] = [];
  recipySource = '';
  isBaseRecipy = false;
  ingredients: Ingredient[] = [];
  steps: PreparationStep[] = [];
  portionSize: string = '';

  photo: string = '';

  currentTab = this.tabs[0].value;

  tags: number[] = [];

  MeasuringUnit = MeasuringUnit;

  isAddNewProduct = false;
  isSubmitting = false;

  subscriptions = new Subscription()

  get groups(): Set<string> {
    let mappedArray = this.ingredients.map((ingr) => ingr.group);
    let filteredarray = mappedArray.filter((group) => group !== undefined);
    return new Set(filteredarray as string[]);
  }

  editStepIndex: number | null = null;

  constructor(private dataMapping: DataMappingService) { }
  ngOnDestroy(): void {
    this.subscriptions.unsubscribe()
  }
  ngOnChanges(changes: SimpleChanges): void {
    if (
      !areObjectsEqual(
        changes['recipyToPatch']?.currentValue,
        changes['recipyToPatch']?.previousValue
      )
    ) {
      this.patchExistingRecipy();
    }
  }

  getUnitText = getUnitText;

  ngOnInit(): void {
    this.tags = this.gettags();
    const recipyToPatch = this.recipyToPatch();
    if (!recipyToPatch || !('id' in recipyToPatch)) {
      this.subscriptions.add(
        this.changesDetected$.pipe(debounceTime(SAVE_CHANGES_AFTER)).subscribe(() => {
          this.saveEditedDraft()
        })
      )
    }

  }

  patchExistingRecipy() {
    const recipyToPatch = this.recipyToPatch()
    if (recipyToPatch) {
      this.recipyName = recipyToPatch.name;
      this.isBaseRecipy = recipyToPatch.isBaseRecipy;
      this.complexity = recipyToPatch.complexity;
      this.isSplitIntoGroups = recipyToPatch.isSplitIntoGroups;
      if (recipyToPatch.source) {
        this.recipySource = recipyToPatch.source;
      }
      if (recipyToPatch.ingrediends?.length) {
        this.ingredients = recipyToPatch.ingrediends;
      }
      if (recipyToPatch.steps?.length) {
        this.steps = recipyToPatch.steps;
      }
      if (recipyToPatch.type?.length) {
        this.selectedTags = recipyToPatch.type;
      }
      if (recipyToPatch.photo) {
        this.photo = recipyToPatch.photo;
      }
      if (recipyToPatch.portionSize) {
        this.portionSize = recipyToPatch.portionSize.toString();
      }
    }
  }

  onTabChange(event: any) {
    this.currentTab = event.detail.value;
  }

  get complexityOptions() {
    return [1, 2, 3];
  }
  getComplexityOptionsText(unit: Complexity) {
    return ComplexityDescription[unit];
  }

  gettags() {
    let tags: number[] = [];
    tags = Object.values(DishType).filter(
      (value) => typeof value === 'number'
    ) as number[];
    return tags;
  }

  getTagsText(tag: DishType) {
    return DishType[tag];
  }

  saveDraft() {
    let draftRecipy: DraftRecipy = this.collectDataNewRecipyOrDraft();
    this.userDataService.addDraftRecipy(draftRecipy)
  }

  saveEditedDraft() {
    let draftRecipy: DraftRecipy = this.collectDataNewRecipyOrDraft();
    draftRecipy.lastEdited = Date.now()

    if (this.recipyToPatchOrder) {
      this.userDataService.updateDraftRecipy(draftRecipy, this.recipyToPatchOrder)

    } else {
      const existingDraftIndex = this.$draftRecipies().findIndex(recipy => recipy.name.trim() === this.recipyName.trim());
      if (existingDraftIndex >= 0) {
        const found = this.$draftRecipies().find(recipy => recipy.name.trim() === this.recipyName.trim())
        if (found) {
          draftRecipy.createdOn = found.createdOn;
        }
        this.userDataService.updateDraftRecipy(draftRecipy, existingDraftIndex)

      } else {
        this.userDataService.addDraftRecipy(draftRecipy)
      }

    }
  }

  collectDataNewRecipyOrDraft(): NewRecipy {
    return {
      name: this.recipyName,
      ingrediends: this.ingredients,
      complexity: this.complexity,
      steps: this.steps,
      type: this.selectedTags,
      author: this.$userEmail() || '',
      createdOn: this.recipyToPatch() ? this.recipyToPatch()!.createdOn : Date.now(),
      isSplitIntoGroups: this.isSplitIntoGroups,
      isBaseRecipy: this.isBaseRecipy,
      source: this.recipySource,
      photo: this.photo,
      portionSize: +this.portionSize,
      notApproved: !this.$isAdmin()
    };
  }
  collectDataExistingRecipy(): Recipy | null {
    if (this.recipyToPatch() && 'id' in this.recipyToPatch()!) {
      return {
        ...(this.recipyToPatch()! as Recipy),
        name: this.recipyName,
        ingrediends: this.ingredients,
        complexity: this.complexity,
        steps: this.steps,
        type: this.selectedTags,
        isSplitIntoGroups: this.isSplitIntoGroups,
        isBaseRecipy: this.isBaseRecipy,
        source: this.recipySource,
        editedBy: this.$userEmail() || '',
        photo: this.photo,
        lastEdited: Date.now(),
        portionSize: +this.portionSize
      };
    } else return null;
  }

  saveNewRecipy() {
    if (this.isSubmitting) {
      return;
    }
    let recipy: NewRecipy = this.collectDataNewRecipyOrDraft();
    this.isSubmitting = true;
    this.recipiesService.addNewRecipy(recipy)
      .pipe(finalize(() => this.isSubmitting = false))
      .subscribe(savedRecipy => {
        if (savedRecipy) {
          this.reset();
        }
      });

  }



  updateRecipy() {
    if (this.isSubmitting) {
      return;
    }
    let updated: Recipy | null = this.collectDataExistingRecipy();
    console.log(updated);
    if (updated) {
      this.isSubmitting = true;
      this.recipiesService.updateRecipy(updated)
        .pipe(finalize(() => this.isSubmitting = false))
        .subscribe()
    }
  }

  onSplitChange(event: any) {
    this.isSplitIntoGroups = event.detail.checked;
  }

  onBaseChange(event: any) {
    this.isBaseRecipy = event.detail.checked;
    this.onChanges()
  }

  onTagClicked(tag: DishType) {
    if (!this.selectedTags.includes(tag)) {
      this.selectedTags.push(tag);
    } else {
      this.selectedTags = this.selectedTags.filter((item) => item !== tag);
    }
    this.onChanges()
  }

  get isReadyToPublish() {
    return !this.notReadyMandatory.length;
  }

  get notReadyMandatory() {
    let list: string[] = [];
    if (this.recipyName.length < 3) {
      list.push('Введіть назву, мінімум 3 символи');
    }
    if (this.portionSize.length < 1) {
      list.push('Вкажіть рекомендований розмір порції');
    }
    if (this.selectedTags.length < 1) {
      list.push('Виберіть хоча б один тег');
    }
    if (this.ingredients.length < 1) {
      list.push('Додайте інгридієнти');
    }
    if (this.steps.length < 1) {
      list.push('Додайте опис приготування');
    }
    if (
      this.isSplitIntoGroups &&
      this.ingredients.some((ingr) => !ingr.group)
    ) {
      list.push('Вкажіть групи для інгридієнтів');
    }
    return list;
  }

  get notReadyOptional() {
    let list: string[] = [];
    if (this.recipySource.length < 3) {
      list.push('Вкажіть джерело рецепту');
    }
    if (this.complexity == Complexity.simple) {
      list.push('Змініть складність');
    }
    if (!this.isSplitIntoGroups) {
      list.push('Розділіть інгридієнти на групи');
    }
    if (!this.isBaseRecipy) {
      list.push('Позначте як базовий рецепт');
    }
    return list;
  }

  onAddIngredient(event: Ingredient) {
    this.ingredients.push(event);
    this.onChanges()
  }

  onDeleteIngr(index: number) {
    this.ingredients = this.ingredients.filter((item, i) => i !== index);
    this.onChanges()
  }

  onDeleteStep(step: PreparationStep) {
    this.steps = this.steps.filter(
      (item) => item.description !== step.description
    );
    this.onChanges()
  }

  onAddNewStep(step: PreparationStep) {
    this.steps.push(step);
    this.onChanges()
  }

  getIngredient(product: string) {
    return this.dataMapping.getProductNameById(product);
  }

  handleReorder(ev: CustomEvent<ItemReorderEventDetail>) {
    ev.detail.complete();
    this.steps = this.move(ev.detail.from, ev.detail.to, this.steps);
    this.onChanges()
  }

  move(from: number, to: number, arr: any[]) {
    const newArr = [...arr];
    const item = newArr.splice(from, 1)[0];
    newArr.splice(to, 0, item);
    return newArr;
  }

  onFileUploaded(event: string) {
    this.photo = event;
    this.onChanges()
  }

  onGroupSelected(event: string, index: number) {
    this.ingredients[index].group = event;
  }

  saveStep() {
    this.editStepIndex = null;
    this.onChanges()
  }

  editStep(index: number) {
    this.editStepIndex = index;
  }

  onDeletePrep(event: { ingredient: Ingredient; description: string }) {
    this.ingredients = this.ingredients.map((ingred) => {
      if (ingred == event.ingredient) {
        ingred.prep = ingred.prep?.filter((prep) => prep !== event.description);
      }
      return ingred;
    });
  }

  onAddPrep(event: { ingredient: Ingredient; description: string }) {
    this.ingredients = this.ingredients.map((ingred) => {
      if (
        ingred == event.ingredient &&
        ingred.amount === event.ingredient.amount
      ) {
        ingred.prep
          ? ingred.prep.push(event.description)
          : (ingred.prep = [event.description]);
      }
      return ingred;
    });
  }

  reset() {
    this.recipyName = '';
    this.isSplitIntoGroups = false;
    this.complexity = Complexity.simple;
    this.selectedTags = [];
    this.recipySource = '';
    this.isBaseRecipy = false;
    this.ingredients = [];
    this.steps = [];
    this.photo = '';
    this.portionSize = '';
  }
  getRecommendedPortion() {
    const recommendedCaloriesPerPortion = 500;
    const totalPortion = this.ingredients.map(ingr => ingr.amount).reduce((prev, cur) => cur += prev);
    const totalCal = this.dataMapping.countRecipyTotalCalories(this.ingredients);
    const recommended = totalPortion * recommendedCaloriesPerPortion / totalCal;
    this.portionSize = Math.round(recommended).toString();
    this.onChanges()
  }

  onChanges() {
    this.changesDetected$.next()
  }
}
