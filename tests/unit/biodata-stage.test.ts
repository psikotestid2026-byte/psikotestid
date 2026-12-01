/**
 * @vitest-environment happy-dom
 */
import { createElement, useState } from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { BiodataStage } from '@/components/assessment/BiodataStage';
import { calendarDateInTimeZone, formatCalendarDateIso, type CalendarDate } from '@/lib/calendarDate';
import { BIRTH_DATE_AGE_MESSAGE, BIRTH_DATE_FUTURE_MESSAGE, PHONE_REQUIRED_MESSAGE, POSITION_REQUIRED_MESSAGE } from '@/lib/participantOpening';

function shiftJakartaDate(years: number, days: number): string {
  const today = calendarDateInTimeZone(new Date()) as CalendarDate;
  const shifted = new Date(Date.UTC(today.year + years, today.month - 1, today.day + days));
  return formatCalendarDateIso({
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  });
}

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const cleanups: Array<() => void> = [];

afterEach(() => {
  while (cleanups.length) cleanups.pop()?.();
});

function mount(props: Record<string, unknown>) {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root: Root = createRoot(host);
  const calls: Array<string> = [];
  const state = {
    phone: String(props.phoneNumber || ''),
    position: String(props.position || ''),
    birthDate: String(props.dateOfBirth || ''),
  };

  function Harness() {
    const [phone, setPhone] = useState(state.phone);
    const [position, setPosition] = useState(state.position);
    const [birthDate, setBirthDate] = useState(state.birthDate);
    return createElement(BiodataStage, {
      userName: 'Sari Wulandari',
      setUserName: () => undefined,
      email: 'sari@example.com',
      setEmail: () => undefined,
      nik: '',
      setNik: () => undefined,
      onSubmit: () => calls.push('submit'),
      brandColor: '#0f766e',
      isGoogleVerified: true,
      showIdentity: true,
      phoneLocked: false,
      positionLocked: false,
      birthDateLocked: false,
      ...props,
      phoneNumber: phone,
      setPhoneNumber: setPhone,
      position,
      setPosition,
      dateOfBirth: birthDate,
      setDateOfBirth: setBirthDate,
    });
  }

  act(() => {
    root.render(createElement(Harness));
  });
  cleanups.push(() => {
    act(() => root.unmount());
    host.remove();
  });
  return { host, calls };
}

function input(host: HTMLElement, id: string) {
  const field = host.querySelector<HTMLInputElement>(`#${id}`);
  if (!field) throw new Error(`Missing #${id}`);
  return field;
}

function typeInto(field: HTMLInputElement, value: string) {
  const proto = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
  proto?.set?.call(field, value);
  act(() => {
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

function submit(host: HTMLElement) {
  const form = host.querySelector('form');
  if (!form) throw new Error('Missing form');
  act(() => {
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
}

describe('opening form', () => {
  it('shows phone and position for a new open-mode candidate and blocks an invalid phone', () => {
    const view = mount({});
    expect(view.host.textContent).toContain('No. Telepon');
    expect(view.host.textContent).toContain('Posisi (Level Posisi)');
    expect(view.host.textContent).toContain('Tanggal Lahir');
    expect(view.host.textContent).toContain('Nama Lengkap');
    expect(input(view.host, 'biodata-phone').readOnly).toBe(false);
    expect(input(view.host, 'biodata-position').readOnly).toBe(false);
    expect(input(view.host, 'biodata-birth-date').readOnly).toBe(false);

    typeInto(input(view.host, 'biodata-phone'), '+08123456789');
    typeInto(input(view.host, 'biodata-position'), 'Staf');
    typeInto(input(view.host, 'biodata-birth-date'), '1990-05-15');
    submit(view.host);
    expect(view.calls).toEqual([]);
    expect(view.host.textContent).toContain(PHONE_REQUIRED_MESSAGE);

    typeInto(input(view.host, 'biodata-phone'), '081234567890');
    typeInto(input(view.host, 'biodata-position'), '-');
    submit(view.host);
    expect(view.calls).toEqual([]);
    expect(view.host.textContent).toContain(POSITION_REQUIRED_MESSAGE);

    typeInto(input(view.host, 'biodata-position'), 'Supervisor Operasional');
    typeInto(input(view.host, 'biodata-birth-date'), shiftJakartaDate(0, 1));
    submit(view.host);
    expect(view.calls).toEqual([]);
    expect(view.host.textContent).toContain(BIRTH_DATE_FUTURE_MESSAGE);

    typeInto(input(view.host, 'biodata-birth-date'), shiftJakartaDate(-9, 1));
    submit(view.host);
    expect(view.calls).toEqual([]);
    expect(view.host.textContent).toContain(BIRTH_DATE_AGE_MESSAGE);

    typeInto(input(view.host, 'biodata-birth-date'), '1990-05-15');
    submit(view.host);
    expect(view.calls).toEqual(['submit']);
  });

  it('prefills a stored phone and does not ask for it again', () => {
    const view = mount({
      phoneNumber: '081234567890',
      phoneLocked: true,
      position: '',
      positionLocked: false,
    });
    const phone = input(view.host, 'biodata-phone');
    expect(phone.readOnly).toBe(true);
    expect(phone.value).toBe('081234567890');
    expect(view.host.textContent).toContain('Sudah tersimpan');
    expect(input(view.host, 'biodata-position').readOnly).toBe(false);

    typeInto(input(view.host, 'biodata-position'), 'Analis SDM');
    typeInto(input(view.host, 'biodata-birth-date'), '1990-05-15');
    submit(view.host);
    expect(view.calls).toEqual(['submit']);
  });

  it('prefills a stored birth date and does not ask for it again', () => {
    const view = mount({
      phoneNumber: '081234567890',
      phoneLocked: true,
      position: 'Analis SDM',
      positionLocked: true,
      dateOfBirth: '1990-05-15',
      birthDateLocked: true,
    });
    const birthDate = input(view.host, 'biodata-birth-date');
    expect(birthDate.readOnly).toBe(true);
    expect(birthDate.value).toBe('1990-05-15');
    expect(view.host.textContent).toContain('Sudah tersimpan');
    submit(view.host);
    expect(view.calls).toEqual(['submit']);
  });

  it('hides identity fields for a mandatory-bundle participant', () => {
    const view = mount({
      showIdentity: false,
      submitLabel: 'Simpan & Mulai Asesmen',
      phoneLocked: false,
      positionLocked: false,
    });
    expect(view.host.querySelector('#biodata-name')).toBeNull();
    expect(view.host.querySelector('#biodata-email')).toBeNull();
    expect(view.host.querySelector('#biodata-nik')).toBeNull();
    expect(view.host.textContent).toContain('Data Sebelum Memulai');
    expect(view.host.textContent).toContain('Tanggal Lahir');
    expect(view.host.textContent).toContain('Simpan & Mulai Asesmen');
    expect(view.host.textContent).toContain('tanggal lahir');
    expect(view.host.textContent).toContain('tidak perlu diisi ulang');
  });
});
