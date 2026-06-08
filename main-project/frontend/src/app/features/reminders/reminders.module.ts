import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { RemindersComponent } from './reminders.component';

const routes: Routes = [
  { path: '', component: RemindersComponent }
];

@NgModule({
  declarations: [],
  imports: [
    CommonModule,
    RemindersComponent,
    RouterModule.forChild(routes)
  ]
})
export class RemindersModule { }
