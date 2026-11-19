import { TestBed } from '@angular/core/testing';
import { SidebarService } from './sidebar.service';

describe('SidebarService', () => {
  let service: SidebarService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [SidebarService],
    });
    service = TestBed.inject(SidebarService);
  });

  it('應該成功建立服務，且預設狀態 isOpen 為 false', () => {
    expect(service).toBeTruthy();
    expect(service.isOpen()).toBe(false);
  });

  describe('toggle() 方法', () => {
    it('呼叫時應切換 isOpen 的狀態 (false -> true)', () => {
      expect(service.isOpen()).toBe(false);
      
      service.toggle();
      expect(service.isOpen()).toBe(true);
    });

    it('連續呼叫時應能來回切換狀態', () => {
      expect(service.isOpen()).toBe(false);
      
      service.toggle();
      expect(service.isOpen()).toBe(true);
      
      service.toggle();
      expect(service.isOpen()).toBe(false);
    });
  });
});
