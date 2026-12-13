import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import { IonModal } from '@ionic/angular';
import { areSetsEqual } from 'src/app/shared/constants';

@Component({
  selector: 'app-add-group-modal',
  templateUrl: './add-group-modal.component.html',
  styleUrls: ['./add-group-modal.component.scss'],
})
export class AddGroupModalComponent implements OnChanges {
  @Input() groups: Set<string> | undefined;
  @Input() ingredindex!: number;
  @Input() textTitle: string | undefined;
  @Input() preselectedGroup: string | undefined;
  @Output() onGroupSelected = new EventEmitter<string>();

  _groups: string[] = ['Основна страва'];
  selectedgroup: string = this._groups[0];

  addNewGroupOn = false;
  newGroup = '';

  @ViewChild(IonModal) modal: IonModal | undefined;

  ngOnChanges(changes: SimpleChanges): void {
    const groupChange = changes['groups'];
    if (groupChange) {
      const current = groupChange.currentValue as Set<string> | undefined;
      const previous = groupChange.previousValue as Set<string> | undefined;
      if (!current || !previous || !areSetsEqual(current, previous)) {
        this._groups = current?.size ? Array.from(current) : ['Основна страва'];
        this.selectPreselectedOrFirst();
      }
    }

    if (changes['preselectedGroup'] && !groupChange) {
      this.selectPreselectedOrFirst();
    }
  }

  cancel(): void {
    void this.modal?.dismiss(null, 'cancel');
  }

  confirm(): void {
    const selected = String(this.selectedgroup);
    this.onGroupSelected.emit(selected);
    void this.modal?.dismiss(selected, 'confirm');
  }

  onGroupName(event: string): void {
    const name = event.trim();
    if (!name) {
      return;
    }
    this.selectOrAddGroup(name);
  }

  addGroup(): void {
    const name = this.newGroup.trim();
    if (name.length < 3) {
      return;
    }

    this.selectOrAddGroup(name);
    this.newGroup = '';
    this.addNewGroupOn = false;
  }

  private selectOrAddGroup(name: string): void {
    const existing = this._groups.find(
      (group) =>
        group.localeCompare(name, undefined, { sensitivity: 'accent' }) === 0
    );
    if (!existing) {
      this._groups.push(name);
    }
    this.selectedgroup = existing ?? name;
  }

  private selectPreselectedOrFirst(): void {
    this.selectedgroup =
      this.preselectedGroup && this._groups.includes(this.preselectedGroup)
        ? this.preselectedGroup
        : this._groups[0];
  }
}
