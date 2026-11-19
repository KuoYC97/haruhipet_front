import { AmountPipe, formatAmount } from './amount';

describe('formatAmount', () => {
  it('整數補滿預設 2 位小數', () => {
    expect(formatAmount(100)).toBe('100.00');
  });

  it('加千分位', () => {
    expect(formatAmount(1234567.5)).toBe('1,234,567.50');
  });

  it('可指定小數位數', () => {
    expect(formatAmount(5.5, 1)).toBe('5.5');
    expect(formatAmount(1200, 0)).toBe('1,200');
  });

  it('超過指定位數時四捨五入', () => {
    expect(formatAmount(1.005, 2)).toBe('1.01');
    expect(formatAmount(2.345, 1)).toBe('2.3');
  });

  it('0 要顯示，不當成空值', () => {
    expect(formatAmount(0)).toBe('0.00');
  });

  it('接受數字字串', () => {
    expect(formatAmount('250')).toBe('250.00');
  });

  it('null、undefined、空字串、非數字回傳空字串', () => {
    expect(formatAmount(null)).toBe('');
    expect(formatAmount(undefined)).toBe('');
    expect(formatAmount('')).toBe('');
    expect(formatAmount('abc')).toBe('');
    expect(formatAmount(NaN)).toBe('');
  });
});

describe('AmountPipe', () => {
  const pipe = new AmountPipe();

  it('transform 與 formatAmount 規則一致', () => {
    expect(pipe.transform(1234.5)).toBe('1,234.50');
    expect(pipe.transform(5.5, 1)).toBe('5.5');
    expect(pipe.transform(null)).toBe('');
  });
});
