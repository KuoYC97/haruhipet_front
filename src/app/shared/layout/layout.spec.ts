import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LayoutComponent } from './layout';
import { Component } from '@angular/core';

@Component({
  template: `
    <app-layout [showTop]="showTop" [showBottom]="showBottom">
      <div top id="test-top">Top Content</div>
      <div content id="test-content">Content Body</div>
      <div bottom id="test-bottom">Bottom Content</div>
    </app-layout>
  `,
  standalone: true,
  imports: [LayoutComponent],
})
class TestHostComponent {
  showTop = true;
  showBottom = false;
}

describe('LayoutComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
  });

  it('應該成功建立元件', () => {
    const layout = fixture.nativeElement.querySelector('app-layout');
    expect(layout).toBeTruthy();
  });

  it('預設情況下應顯示頂部區塊，不顯示底部區塊', () => {
    const topEl = fixture.nativeElement.querySelector('#test-top');
    const contentEl = fixture.nativeElement.querySelector('#test-content');
    const bottomEl = fixture.nativeElement.querySelector('#test-bottom');

    expect(topEl).toBeTruthy();
    expect(contentEl).toBeTruthy();
    expect(bottomEl).toBeFalsy();
  });

  it('當 showTop 為 false 時，不應該顯示頂部區塊', () => {
    fixture.componentInstance.showTop = false;
    fixture.detectChanges();

    const topEl = fixture.nativeElement.querySelector('#test-top');
    expect(topEl).toBeFalsy();
  });

  it('當 showBottom 為 true 時，應顯示底部區塊', () => {
    fixture.componentInstance.showBottom = true;
    fixture.detectChanges();

    const bottomEl = fixture.nativeElement.querySelector('#test-bottom');
    expect(bottomEl).toBeTruthy();
  });
});
