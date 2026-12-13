import { Component, EventEmitter, inject, Input, OnInit, Output } from '@angular/core';
import { ActionSheetButton } from '@ionic/angular';


import { Recipy } from 'src/app/models/recipies.models';
import { UserDataService } from 'src/app/services/user-data.service';


@Component({
  selector: 'app-collections-action-sheet',
  templateUrl: './collections-action-sheet.component.html',
  styleUrls: ['./collections-action-sheet.component.scss'],
})
export class CollectionsActionSheetComponent implements OnInit {
  userDataService = inject(UserDataService);

  $userCollections = this.userDataService.userRecipeCollections;

  ngOnInit(): void {
    this.actionSheetItems = this.getItems();
  }

  actionSheetItems: ActionSheetButton[] = [];


  @Input() recipy!: Recipy;

  @Input() isIconPresentation = true;
  @Input() buttonTitle = '';
  @Input() buttonColor = 'primary'

  @Output() dismissed = new EventEmitter<void>()

  getItems(): ActionSheetButton[] {

    return this.$userCollections().map((collection) => ({
      text: collection.name,
      role: 'selected',
      data: {
        collection: collection.name
      },
      icon: this.getIsInCollection(collection.name) ? "checkmark-outline" : ""
    }));

  }

  onDismissed(event: CustomEvent<{ data?: { collection?: string } }>) {
    const selected = event.detail.data?.collection;
    if (selected) {
      this.onCollectionSelected(selected);
    }
    this.dismissed.emit();
  }

  getIsInCollection(collection: string) {
    return this.$userCollections()
      .find((coll) => coll.name == collection)
      ?.recipies?.find((recipy) => recipy == this.recipy.id);
  }

  onCollectionSelected(collection: string) {
    const updatedCollections = this.$userCollections().map((coll) => {
      if (coll.name !== collection) {
        return coll;
      }

      const currentRecipies = coll.recipies ?? [];
      const recipies = currentRecipies.includes(this.recipy.id)
        ? currentRecipies.filter((id) => id !== this.recipy.id)
        : [...currentRecipies, this.recipy.id];

      return { ...coll, recipies };
    });
    this.userDataService.updateCollections(updatedCollections);
  }
  updateItems() {
    this.actionSheetItems = this.getItems();
  }
}
